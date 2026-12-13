const lessons = require('../models/regentsLessons');
const { regentsDB } = require('./localState');
const { normalizeResponses, studentQuestion, results } = require('../utils/regentsContent');
const { bad } = require('../utils/input');

function lessonFor(id) {
  const lesson = lessons.find((item) => item.id === id);
  if (!lesson) throw Object.assign(new Error('Lesson was not found.'), { statusCode: 404 });
  return lesson;
}

function list() {
  return lessons.map(({ blocks, checks, ...lesson }) => ({ ...lesson, questionCount: checks.length }));
}

function read(id) {
  const lesson = lessonFor(id);
  return { ...lesson, checks: lesson.checks.map((question) => ({ ...studentQuestion(question), id: question.id })) };
}

async function check(id, checkId, response, userId) {
  const question = lessonFor(id).checks.find(({ id }) => id === checkId);
  if (!question) throw bad('Choose a lesson self-check.');
  const [result] = results([question], normalizeResponses([question], [response]));
  if (result.autoPoints === result.autoAvailable && userId) {
    await (await regentsDB()).execute({
      sql: 'INSERT INTO RegentsLessonProgress(user_id,lesson_id,check_id) VALUES(?,?,?) ON CONFLICT DO NOTHING',
      args: [userId, id, checkId],
    });
  }
  return result;
}

async function progress(userId) {
  const { rows } = await (await regentsDB()).execute({
    sql: 'SELECT lesson_id, check_id, completed_at FROM RegentsLessonProgress WHERE user_id=? ORDER BY lesson_id,check_id',
    args: [userId],
  });
  return rows;
}

module.exports = { read, check, list, lessonFor, progress };
