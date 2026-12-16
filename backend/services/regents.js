const { createHash, randomUUID, randomInt } = require('node:crypto');
const { db } = require('../models/db');
const { local, regentsDB } = require('./localState');
const { writeTransaction } = require('../utils/transaction');
const { bad, text } = require('../utils/input');
const { normalizeQuestions, studentQuestion, normalizeResponses, results } = require('../utils/regentsContent');
const builtIn = require('../models/regentsCatalog');
const alternates = require('../models/regentsAlternates');
const { variationQuestion } = require('../utils/regentsVariations');

const publicExpiry = 2 * 24 * 60 * 60 * 1000;
let nextCleanup = 0;

function courseCode(value = 'algebra-i') {
  if (!['algebra-i', 'algebra-ii'].includes(value)) throw bad('Choose Algebra I or Algebra II.');
  return value;
}

function quizSummary({ questions, ...quiz }) {
  return { ...quiz, questionCount: questions.length };
}

function missing(label) {
  return Object.assign(new Error(label + ' was not found.'), { statusCode: 404 });
}

function conflict(message) {
  return Object.assign(new Error(message), { statusCode: 409 });
}

function readQuiz(row, includeQuestions = true) {
  if (!row) return null;
  return {
    id: row.id, title: row.title, description: row.description, course: row.course,
    published: Boolean(row.published), revision: row.revision,
    ...(includeQuestions ? { questions: JSON.parse(row.questions) } : { questionCount: row.question_count }),
  };
}

async function listPublic() {
  const quizzes = builtIn.map(quizSummary);
  const { rows } = await (await regentsDB()).execute(`SELECT id,title,description,course,published,revision,
    json_array_length(questions) AS question_count FROM RegentsQuizzes
    WHERE published=1 ORDER BY updated_at DESC, id LIMIT 100`);
  return quizzes.concat(rows.map((row) => readQuiz(row, false)));
}

async function quizFor(id, { owner, publicOnly = false } = {}, client) {
  const preset = builtIn.find((quiz) => quiz.id === id);
  if (preset) return preset;
  const { rows } = await (client || await regentsDB()).execute({
    sql: `SELECT * FROM RegentsQuizzes WHERE id=? AND ${publicOnly ? 'published=1' : 'owner_id=?'}`,
    args: publicOnly ? [id] : [id, owner],
  });
  const quiz = readQuiz(rows[0]);
  if (!quiz) throw missing('Quiz');
  return quiz;
}

function studentQuiz(quiz) {
  return { ...quiz, questions: quiz.questions.map(studentQuestion) };
}

async function readPublic(id) {
  return studentQuiz(await quizFor(id, { publicOnly: true }));
}

async function runPublic(id, body) {
  const quiz = await quizFor(id, { publicOnly: true });
  if (body?.revision !== quiz.revision) throw conflict('This quiz changed. Reopen it to try the current version.');
  return results(quiz.questions, normalizeResponses(quiz.questions, body.responses));
}

function versionQuestions(quiz, previous = []) {
  return quiz.questions.map((original, index) => {
    const previousQuestion = previous[index];
    const last = previousQuestion?.prompt;
    if (original.variation) {
      let generated;
      for (let draw = 0; draw < 5; draw++) {
        generated = variationQuestion(original, original.variation);
        if (generated.prompt !== last) break;
      }
      const { variation, ...question } = generated;
      return question;
    }
    const alternate = alternates.get(original);
    if (!alternate || !last) return original;
    // Choice order can change when a version is drawn. For questions with
    // identical stems, compare choice content to distinguish the two versions.
    const useAlternate = last === original.prompt && (last !== alternate.prompt ||
      !original.options || original.options.every((option) => previousQuestion.options?.includes(option)));
    const question = useAlternate ? alternate : original;
    if (question.type !== 'choice') return question;
    const correct = question.options[question.answer];
    const options = question.options.slice();
    for (let i = options.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [options[i], options[j]] = [options[j], options[i]];
    }
    return { ...question, options, answer: options.indexOf(correct) };
  });
}

async function publicAttempt(client, quizId, id, browser) {
  if (!browser || !id) throw missing('Practice attempt');
  const { rows } = await client.execute({
    sql: 'SELECT quiz,expires,submitted_hash FROM RegentsPublicAttempts WHERE id=? AND quiz_id=? AND browser=? AND expires>?',
    args: [id, quizId, browser, Date.now()],
  });
  if (!rows.length) throw missing('Practice attempt');
  return { quiz: JSON.parse(rows[0].quiz), expires: Number(rows[0].expires), submitted: rows[0].submitted_hash };
}

async function startPublic(quizId, browser, previousId) {
  const client = await regentsDB();
  const now = Date.now();
  if (now > nextCleanup) {
    await client.batch([
      { sql: 'DELETE FROM RegentsPublicAttempts WHERE expires<=?', args: [now] },
      { sql: 'DELETE FROM RegentsHints WHERE expires<=?', args: [now] },
    ], 'write');
    nextCleanup = now + 60 * 60 * 1000;
  }
  const quiz = await quizFor(quizId, { publicOnly: true }, client);
  const { rows } = previousId ? await client.execute({
    sql: 'SELECT quiz FROM RegentsPublicAttempts WHERE id=? AND browser=? AND quiz_id=? AND expires>?',
    args: [previousId, browser, quizId, now],
  }) : { rows: [] };
  const questions = versionQuestions(quiz, rows[0] ? JSON.parse(rows[0].quiz).questions : []);
  const version = { ...quiz, questions, canVary: quiz.questions.some((question) => question.variation || alternates.has(question)) };
  const attemptId = randomUUID();
  await client.execute({
    sql: 'INSERT INTO RegentsPublicAttempts(id,browser,quiz_id,quiz,expires) VALUES(?,?,?,?,?)',
    args: [attemptId, browser, quizId, JSON.stringify(version), now + publicExpiry],
  });
  return { ...studentQuiz(version), attemptId };
}

async function resumePublic(quizId, id, browser) {
  const { quiz, submitted } = await publicAttempt(await regentsDB(), quizId, id, browser);
  return { ...studentQuiz(quiz), attemptId: id, submitted: Boolean(submitted) };
}

async function submitPublic(quizId, id, browser, body) {
  const client = await regentsDB();
  const { quiz, submitted } = await publicAttempt(client, quizId, id, browser);
  const responses = normalizeResponses(quiz.questions, body?.responses);
  // Persist only a salted fingerprint so a retried submission can be scored
  // again without retaining the practice answers on the server.
  const fingerprint = createHash('sha256').update(browser).update(JSON.stringify(responses)).digest('hex');
  if (submitted && submitted !== fingerprint) throw conflict('This quiz has already been submitted. Start another version to try again.');
  if (!submitted) {
    const update = await client.execute({
      sql: 'UPDATE RegentsPublicAttempts SET submitted_hash=? WHERE id=? AND (submitted_hash IS NULL OR submitted_hash=?)',
      args: [fingerprint, id, fingerprint],
    });
    if (!update.rowsAffected) throw conflict('This quiz has already been submitted. Start another version to try again.');
  }
  return results(quiz.questions, responses);
}

async function assistanceAttempt({ assigned, quizId, id, browser, userId }) {
  const client = await regentsDB();
  if (assigned) {
    const row = await assignmentFor(client, id, userId, 'student');
    return { questions: JSON.parse(row.questions), submitted: Boolean(row.responses), client };
  }
  const { quiz, submitted, expires } = await publicAttempt(client, quizId, id, browser);
  return { questions: quiz.questions, submitted: Boolean(submitted), expires, client };
}

async function listDrafts(owner) {
  const { rows } = await (await regentsDB()).execute({
    sql: `SELECT id,title,description,course,published,revision,json_array_length(questions) AS question_count
          FROM RegentsQuizzes WHERE owner_id=? ORDER BY updated_at DESC, id LIMIT 100`,
    args: [owner],
  });
  return rows.map((row) => readQuiz(row, false));
}

async function saveQuiz(owner, id, body) {
  if (id && builtIn.some((quiz) => quiz.id === id)) throw bad('Save a copy to edit a built-in quiz.');
  const title = text(body?.title, 'Title', 120, { optional: false }).trim();
  const description = text(body.description, 'Description', 450).trim();
  const questions = normalizeQuestions(body.questions);
  if (typeof body.published !== 'boolean') throw bad('Choose whether to publish.');
  const course = body.course === undefined ? null : courseCode(body.course);
  const fields = [title, description, JSON.stringify(questions), Number(body.published)];
  const client = await regentsDB();
  if (!id) {
    id = randomUUID();
    await client.execute({
      sql: 'INSERT INTO RegentsQuizzes(id,owner_id,title,description,questions,published,course) VALUES(?,?,?,?,?,?,?)',
      args: [id, owner, ...fields, course || 'algebra-i'],
    });
  } else {
    const update = await client.execute({
      sql: `UPDATE RegentsQuizzes SET title=?,description=?,questions=?,published=?,course=COALESCE(?,course),
            revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND owner_id=? AND revision=?`,
      args: [...fields, course, id, owner, body.revision ?? null],
    });
    if (!update.rowsAffected) throw conflict('The quiz could not be updated. Reopen it before saving again.');
  }
  return quizFor(id, { owner }, client);
}

async function studentNames(records) {
  const ids = [...new Set(records.map((record) => record.student_id))];
  if (!ids.length) return new Map();
  const { rows } = await db.execute({
    sql: 'SELECT id,email FROM Users WHERE id IN (' + ids.map(() => '?').join(',') + ')',
    args: ids,
  });
  return new Map(rows.map((row) => [Number(row.id), row.email]));
}

async function assignmentFor(client, id, userId, role) {
  const { rows } = await client.execute({
    sql: `SELECT a.id,a.title,a.course,a.questions,a.created_at,a.student_id,
          r.responses,r.review,r.submitted_at FROM RegentsAssignments a
          LEFT JOIN RegentsAttempts r ON r.assignment_id=a.id
          WHERE a.id=? AND a.${role === 'tutor' ? 'tutor_id' : 'student_id'}=?`,
    args: [id, userId],
  });
  if (!rows.length) throw missing('Assignment');
  return { ...rows[0] };
}

async function assignQuiz(tutor, body) {
  const email = text(body?.email, 'Student email', 254, { optional: false }).trim().toLowerCase();
  const quizId = text(body?.quizId, 'Quiz', 64, { optional: false });
  const client = await regentsDB();
  const findStudent = async (connection) => {
    const { rows } = await connection.execute({
      sql: 'SELECT id FROM Users WHERE LOWER(TRIM(email))=? AND is_banned=0',
      args: [email],
    });
    if (!rows.length) throw missing('Student account');
    return Number(rows[0].id);
  };
  const localStudent = local() ? await findStudent(db) : null;
  return writeTransaction(async (tx) => {
    const target = localStudent ?? await findStudent(tx);
    const quiz = await quizFor(quizId, { owner: tutor }, tx);
    const { rows } = await tx.execute({
      sql: `SELECT questions FROM RegentsAssignments
            WHERE student_id=? AND tutor_id=? AND course=? AND
              (source_quiz_id=? OR (source_quiz_id IS NULL AND title=?))
            ORDER BY rowid DESC LIMIT 1`,
      args: [target, tutor, quiz.course, quiz.id, quiz.title],
    });
    const questions = versionQuestions(quiz, rows[0] ? JSON.parse(rows[0].questions) : []);
    const id = randomUUID();
    await tx.execute({
      sql: 'INSERT INTO RegentsAssignments(id,tutor_id,student_id,title,questions,course,source_quiz_id) VALUES(?,?,?,?,?,?,?)',
      args: [id, tutor, target, quiz.title, JSON.stringify(questions), quiz.course, quiz.id],
    });
    return { id, title: quiz.title };
  }, client);
}

async function listAssignments(userId, role) {
  const { rows } = await (await regentsDB()).execute({
    sql: `SELECT a.id,a.title,a.course,a.created_at,a.student_id,r.submitted_at
          FROM RegentsAssignments a
          LEFT JOIN RegentsAttempts r ON r.assignment_id=a.id
          WHERE a.${role === 'tutor' ? 'tutor_id' : 'student_id'}=? ORDER BY a.created_at DESC, a.id LIMIT 100`,
    args: [userId],
  });
  const names = role === 'tutor' ? await studentNames(rows) : null;
  return rows.map((row) => ({
    id: row.id, title: row.title, course: row.course, createdAt: row.created_at, submittedAt: row.submitted_at,
    ...(names ? { studentEmail: names.get(Number(row.student_id)) || 'Former student' } : {}),
  }));
}

function assignmentDetails(row, role) {
  const questions = JSON.parse(row.questions);
  const review = row.review ? JSON.parse(row.review) : {};
  return {
    id: row.id, title: row.title, course: row.course, submittedAt: row.submitted_at,
    questions: questions.map(studentQuestion),
    ...(role === 'tutor' ? { studentEmail: row.student_email, reviewVersion: row.review } : {}),
    result: row.responses ? results(questions, JSON.parse(row.responses), review) : null,
  };
}

async function readAssignment(id, userId, role) {
  const row = await assignmentFor(await regentsDB(), id, userId, role);
  if (role === 'tutor') row.student_email = (await studentNames([row])).get(Number(row.student_id)) || 'Former student';
  return assignmentDetails(row, role);
}

async function submitAssignment(id, student, body) {
  return writeTransaction(async (tx) => {
    const row = await assignmentFor(tx, id, student, 'student');
    if (row.responses) return assignmentDetails(row, 'student');
    const questions = JSON.parse(row.questions);
    const responses = normalizeResponses(questions, body?.responses);
    await tx.execute({
      sql: 'INSERT INTO RegentsAttempts(assignment_id,responses) VALUES(?,?)',
      args: [id, JSON.stringify(responses)],
    });
    return assignmentDetails(await assignmentFor(tx, id, student, 'student'), 'student');
  }, await regentsDB());
}

async function saveReview(id, tutor, body) {
  const updated = await writeTransaction(async (tx) => {
    const row = await assignmentFor(tx, id, tutor, 'tutor');
    if (!row.responses) throw conflict('Wait for the student to submit.');
    if (body?.version !== row.review) throw conflict('This review changed. Reopen the assignment before saving.');
    const questions = JSON.parse(row.questions);
    if (!Array.isArray(body.review) || body.review.length !== questions.length) throw bad('Supply a review entry for each question.');
    const review = {};
    body.review.forEach((entry, index) => {
      if (entry == null) return;
      if (!Number.isInteger(entry.earned) || entry.earned < 0 || entry.earned > questions[index].points) {
        throw bad('Check the points for question ' + (index + 1) + '.');
      }
      review[index] = { earned: entry.earned, comment: text(entry.comment, 'Comment', 1000).trim() };
    });
    await tx.execute({ sql: 'UPDATE RegentsAttempts SET review=? WHERE assignment_id=?', args: [JSON.stringify(review), id] });
    return { ...row, review: JSON.stringify(review) };
  }, await regentsDB());
  updated.student_email = (await studentNames([updated])).get(Number(updated.student_id)) || 'Former student';
  return assignmentDetails(updated, 'tutor');
}

async function exportAssignments(user) {
  const { rows } = await (await regentsDB()).execute({
    sql: `SELECT a.id,a.title,a.course,a.created_at,r.responses,r.review,r.submitted_at
          FROM RegentsAssignments a LEFT JOIN RegentsAttempts r ON r.assignment_id=a.id
          WHERE a.student_id=? ORDER BY a.created_at`,
    args: [user],
  });
  return rows;
}

async function exportQuizzes(owner) {
  const { rows } = await (await regentsDB()).execute({
    sql: 'SELECT * FROM RegentsQuizzes WHERE owner_id=? ORDER BY updated_at',
    args: [owner],
  });
  return rows.map((row) => readQuiz(row));
}

async function eraseData(client, user) {
  if (local()) return;
  await client.execute({ sql: 'DELETE FROM RegentsLessonProgress WHERE user_id=?', args: [user] });
  await client.execute({
    sql: `DELETE FROM RegentsHints WHERE scope='assignment' AND attempt_id IN
          (SELECT id FROM RegentsAssignments WHERE student_id=? OR tutor_id=?)`,
    args: [user, user],
  });
  await client.execute({
    sql: `DELETE FROM RegentsAttempts WHERE assignment_id IN
          (SELECT id FROM RegentsAssignments WHERE student_id=? OR tutor_id=?)`,
    args: [user, user],
  });
  await client.execute({ sql: 'DELETE FROM RegentsAssignments WHERE student_id=? OR tutor_id=?', args: [user, user] });
  await client.execute({ sql: 'DELETE FROM RegentsQuizzes WHERE owner_id=?', args: [user] });
}

module.exports = {
  listPublic, readPublic, runPublic, listDrafts, readDraft: (owner, id) => quizFor(id, { owner }),
  saveQuiz, assignQuiz, listAssignments, readAssignment, submitAssignment, saveReview,
  builtIn: () => builtIn.map(quizSummary), courseCode, exportAssignments, exportQuizzes, eraseData,
  startPublic, resumePublic, submitPublic, assistanceAttempt, publicExpiry,
};
