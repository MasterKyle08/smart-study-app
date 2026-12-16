const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

Object.assign(process.env, {
  NODE_ENV: 'production', LOCAL_DEVELOPMENT: '0', LOCAL_FREE_ONLY: '0',
  TURSO_DATABASE_URL: 'file::memory:?cache=shared', TURSO_AUTH_TOKEN: '',
  JWT_SECRET: 'isolated-regents-fixture', PREMIUM_USER_EMAILS: '',
  GOOGLE_API_KEY: '', GOOGLE_FREE_API_KEY: '', GOOGLE_PREMIUM_API_KEY: '', RATE_LIMIT_MAX_REQUESTS: '1000',
});
const anchor = require('@libsql/client').createClient({ url: process.env.TURSO_DATABASE_URL });
const { db, init, close } = require('../models/db');
const User = require('../models/User');
const adm = require('../services/admin');
const login = require('../services/loginSessions');
const { normalizeQuestions } = require('../utils/regentsContent');
const { checkEquation } = require('../utils/regentsMath');
const diagnostic = require('../models/regentsDiagnostic');
const algebraTwo = require('../models/regentsAlgebraTwo');
const password = 'regents-fixture-password';
let server, base, tutor, student, other, tutorCookie, studentCookie, otherCookie;

async function session(user, adminSession = false) {
  const token = await login.issue(user);
  let cookie = 'ss_token=' + token;
  if (adminSession) {
    const { sid } = await login.read(token);
    cookie += '; ss_admin=' + adm.signAdminToken(user, { id: sid, generation: 0 });
  }
  return cookie;
}

test.before(async () => {
  await init();
  tutor = await User.create('regents-tutor@example.test', await bcrypt.hash(password, 4));
  tutor = await User.updateFields(tutor.id, { role: 'admin' });
  student = await User.create('regents-student@example.test', 'unused');
  other = await User.create('regents-other@example.test', 'unused');
  tutorCookie = await session(tutor, true);
  studentCookie = await session(student);
  otherCookie = await session(other);
  server = require('../app').listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await close();
  anchor.close();
});

async function request(path, { cookie, method = 'GET', data } = {}) {
  const response = await fetch(base + '/api' + path, {
    method, headers: { ...(cookie ? { cookie } : {}), 'content-type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
}

test('Lessons cover the full catalog and save only signed-in correct checks', async () => {
  const library = await request('/regents/lessons');
  assert.equal(library.data.filter(({ course }) => course === 'algebra-ii').length, 12);
  assert.equal(library.data.filter(({ course }) => course === 'algebra-i').length, 14);
  const path = '/regents/lessons/algebra-ii-exponents-complex';
  const lesson = await request(path);
  assert.equal(lesson.data.checks.length, 2);
  assert.equal('answer' in lesson.data.checks[0], false);
  const check = (answer, cookie) => request(path + '/check/' + lesson.data.checks[0].id, { method: 'POST', cookie, data: { answer } });
  assert.equal((await check('\\frac{1}{27}')).data.earned, 1);
  assert.equal((await check('27', otherCookie)).data.earned, 0);
  assert.deepEqual((await request('/regents/progress', { cookie: otherCookie })).data, []);
  await check('\\frac{1}{27}', otherCookie);
  await check('\\frac{1}{27}', otherCookie);
  assert.equal((await request('/regents/progress', { cookie: otherCookie })).data.length, 1);
  assert.deepEqual((await request('/regents/progress', { cookie: studentCookie })).data, []);
  assert.equal((await require('../services/account').exportData(other)).regentsLessonProgress.length, 1);
  assert.equal((await request('/study/explain-snippet', { method: 'POST', data: { snippet: 'Solve an equation' } })).data.code, 'AI_SIGN_IN_REQUIRED');
  const objective = await request('/study/quiz-answer-feedback', {
    method: 'POST', data: { question: { questionType: 'numeric', correctAnswer: '2' }, userAnswer: '2' },
  });
  assert.equal(objective.data.correctness, 'correct');
});

test('Released exam scoring preserves booklet order and links all 105 questions to lessons and quizzes', async () => {
  const { data: exams } = await request('/regents/exams');
  assert.deepEqual(exams.map(({ id }) => id), ['august-2026', 'june-2026', 'june-2025']);
  const keys = ['311243242244134231114434', '123233212432244143244133', '324341142321343111214143'];
  const { data: lessons } = await request('/regents/lessons');
  const { data: quizzes } = await request('/regents/public');
  for (const [index, { id }] of exams.entries()) {
    const path = '/regents/exams/' + id;
    const { data: exam } = await request(path);
    assert.equal(exam.questions.length, 35);
    assert.equal(exam.key, undefined);
    assert.equal(exam.materials, undefined);
    assert.deepEqual(exam.questions.map(({ number }) => number), Array.from({ length: 35 }, (_, index) => index + 1));
    assert.ok(exam.questions.every(({ page }) => page >= 2 && page <= exam.pages));
    assert.equal(exam.questions.reduce((sum, { credits }) => sum + credits, 0), 82);
    const answers = [...keys[index]].map(Number);
    answers[0] = null;
    const grading = { method: 'POST', data: { answers } };
    const { status, data: score } = await request(path + '/score', grading);
    assert.equal(status, 200);
    assert.equal(score.earned, 46);
    assert.equal(score.written, 34);
    assert.ok(score.items.every(({ lessonId }) => lessons.some(({ id }) => id === lessonId) && quizzes.some(({ id }) => id === lessonId)));
    assert.match(score.materials.ratingGuide, /-rg\.pdf$/);
    assert.equal((await request(path + '/score', { ...grading, data: { answers: [1, 5] } })).status, 400);
  }
});

test('Released booklets only fetch known NYSED PDFs and recover after a bad upstream response', async (t) => {
  const httpFetch = global.fetch;
  const official = 'https://www.nysedregents.org/algebraone/826/algone-82026-exam.pdf';
  const pdf = '%PDF-1.4\n%%EOF';
  let calls = 0;
  t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, official);
    assert.equal(options.redirect, 'error');
    calls++;
    return new Response(calls === 1 ? '<html>Unavailable</html>' : pdf, {
      headers: { 'content-type': 'application/pdf' },
    });
  });
  const path = base + '/api/regents/exams/';
  assert.equal((await httpFetch(path + 'unknown/booklet')).status, 404);
  assert.equal(calls, 0);
  assert.equal((await httpFetch(path + 'august-2026/booklet')).status, 502);
  const results = await Promise.all([
    httpFetch(path + 'august-2026/booklet'),
    httpFetch(path + 'august-2026/booklet?url=https://example.test'),
  ]);
  for (const response of results) {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/pdf');
    assert.equal(await response.text(), pdf);
  }
  assert.equal(calls, 2);
});

test('Algebra I sets cover the Next Generation blueprint and grade both versions', async () => {
  const { quizzes } = require('../models/regentsAlgebraOne');
  const alternate = require('../models/regentsAlternates');
  const { results, normalizeResponses } = require('../utils/regentsContent');
  const topics = quizzes.filter(({ stage }) => stage);
  const standards = new Set(topics.flatMap(({ questions }) => questions.map(({ standard }) => standard).filter(Boolean)));
  assert.deepEqual(standards, new Set([
    'N-RN.3a N-RN.3b N-Q.1 N-Q.3',
    'A-SSE.1a A-SSE.1b A-SSE.2 A-SSE.3c A-APR.1 A-APR.3 A-CED.1 A-CED.2 A-CED.3 A-CED.4',
    'A-REI.1a A-REI.3 A-REI.4a A-REI.4b A-REI.6a A-REI.7a A-REI.10 A-REI.11 A-REI.12',
    'F-IF.1 F-IF.2 F-IF.3 F-IF.4 F-IF.5 F-IF.6 F-IF.7a F-IF.7b F-IF.8a F-IF.9',
    'F-BF.1a F-BF.3a F-LE.1a F-LE.1b F-LE.1c F-LE.2 F-LE.3 F-LE.5',
    'S-ID.1 S-ID.2 S-ID.3 S-ID.5 S-ID.6a S-ID.7 S-ID.8 S-ID.9',
  ].join(' ').split(' ')));
  const mixed = quizzes.find(({ id }) => id === 'algebra-i-mixed-review');
  const credits = mixed.questions.reduce((sum, question) => sum + question.points, 0);
  for (const [category, min, max] of [['N', 4, 10], ['A', 48, 61], ['F', 24, 32], ['S', 7, 15]]) {
    const points = mixed.questions.filter(({ standard }) => standard.startsWith(category + '-'))
      .reduce((sum, question) => sum + question.points, 0);
    assert.ok(points / credits * 100 >= min && points / credits * 100 <= max, category);
  }
  for (const quiz of quizzes) {
    const variants = quiz.questions.map((question) => alternate.get(question));
    assert.ok(variants.every(Boolean), quiz.id);
    for (const questions of [quiz.questions, variants]) {
      normalizeQuestions(questions);
      const responses = normalizeResponses(questions, questions.map(({ answer }) => ({ answer })));
      assert.ok(results(questions, responses).every(({ earned, autoAvailable }) => earned === autoAvailable), quiz.id);
    }
  }
  const { data: catalog } = await request('/regents/public');
  assert.equal(catalog.filter(({ course, diagnostic }) => course === 'algebra-i' && diagnostic).length, 2);
  const path = '/regents/public/algebra-i-numbers/attempts';
  const first = await request(path, { method: 'POST', data: {} });
  const next = (previousId) => request(path, { method: 'POST', cookie: first.cookie, data: { previousId } });
  const second = await next(first.data.attemptId);
  const third = await next(second.data.attemptId);
  const choices = ({ data }) => data.questions.find(({ skill }) => skill === 'Predict whether a result is irrational').options.slice().sort();
  assert.notDeepEqual(choices(first), choices(second));
  assert.deepEqual(choices(first), choices(third));
});

test('Every lesson has full worked examples with renderable math', async () => {
  const katex = require('katex');
  const { data: library } = await request('/regents/lessons');
  for (const { id } of library) {
    const { data: lesson } = await request('/regents/lessons/' + id);
    const examples = lesson.blocks.filter(({ steps }) => steps);
    assert.ok(examples.length >= 3, id);
    assert.equal(new Set(lesson.blocks.map((block) => block.id)).size, lesson.blocks.length, id);
    for (const example of examples) {
      assert.ok(example.steps.length >= 2, example.title);
      for (const { title, note, equations } of example.steps) {
        assert.ok(title && (note || equations.length), example.title);
        for (const formula of equations) {
          assert.doesNotThrow(() => katex.renderToString(formula, { displayMode: true, throwOnError: true, trust: false }), formula);
        }
      }
    }
  }
});

test('Quiz versions are browser-bound, retried safely, and require submission before solution chat', async () => {
  const ai = require('../services/ai');
  const original = ai.replyToRegents;
  const payloads = [];
  ai.replyToRegents = async (payload) => {
    payloads.push(payload);
    if (payload.mode === 'hint' && payloads.length === 1) throw Object.assign(new Error('Fixture timeout'), { statusCode: 503 });
    return payload.options?.[0] || 'Fixture lesson chat.';
  };
  try {
    const base = '/regents/public/' + diagnostic.id + '/attempts';
    const start = await request(base, { method: 'POST', data: {} });
    const id = start.data.attemptId;
    const attemptPath = base + '/' + id;
    const cookie = otherCookie + '; ' + start.cookie;
    assert.equal((await request(attemptPath)).status, 404);
    assert.deepEqual((await request(attemptPath, { cookie })).data.questions, start.data.questions);
    const post = (path, data = {}, member = cookie) => request(path, { method: 'POST', cookie: member, data });
    assert.equal((await post(attemptPath + '/hint/0', {}, start.cookie)).data.code, 'AI_SIGN_IN_REQUIRED');
    assert.equal((await post(attemptPath + '/review/0', { message: 'Explain' })).status, 400);
    assert.equal((await post(attemptPath + '/hint/0')).status, 503);
    const hint = await post(attemptPath + '/hint/0');
    assert.equal(hint.status, 200);
    assert.equal((await post(attemptPath + '/hint/0')).data.reply, hint.data.reply);
    assert.equal(payloads.length, 2);
    assert.deepEqual(Object.keys(payloads[1].context), ['prompt', 'skill', 'graph']);
    const responses = diagnostic.questions.map(({ answer }) => ({ answer }));
    const scored = await post(attemptPath + '/submit', { responses });
    assert.ok(scored.data.every(({ earned, autoAvailable }) => earned === autoAvailable));
    assert.equal((await post(attemptPath + '/submit', { responses })).status, 200);
    assert.equal((await post(attemptPath + '/submit', { responses: responses.map(() => ({})) })).status, 409);
    assert.equal((await post(attemptPath + '/review/0', { message: 'Explain' })).status, 200);
    assert.equal(payloads.at(-1).context.solution, diagnostic.questions[0].explanation);
    assert.equal((await post('/regents/lessons/algebra-i-equations/chat', { message: 'Explain', blockId: 'example' })).status, 200);
    assert.equal(payloads.at(-1).context.blocks[0].id, 'example');
    assert.match(payloads.at(-1).context.blocks[0].steps[1].equations[0], /frac/);
    const retry = await post(base, { previousId: id });
    assert.equal(retry.status, 200);
    assert.ok(retry.data.questions.every((question, index) => question.prompt !== start.data.questions[index].prompt));
    assert.deepEqual(retry.data.questions.map(({ points, standard, type }) => [points, standard, type]),
      start.data.questions.map(({ points, standard, type }) => [points, standard, type]));
  } finally { ai.replyToRegents = original; }
});

test('Tutor number templates produce gradeable questions with distinct choices and snapshot assigned versions', async () => {
  const { labels, variationQuestion } = require('../utils/regentsVariations');
  for (const variation of Object.keys(labels)) {
    for (const type of ['choice', 'equation']) {
      const source = { type, skill: variation, variation };
      const [preview] = normalizeQuestions([source]);
      assert.equal(preview.variation, variation);
      for (let i = 0; i < 10; i++) {
        const generated = variationQuestion(preview, variation);
        delete generated.variation;
        assert.doesNotThrow(() => normalizeQuestions([generated]));
      }
    }
  }
  const template = { type: 'equation', skill: 'Linear equations', variation: 'linear' };
  const draft = await request('/regents/tutor/quizzes', {
    cookie: tutorCookie, method: 'POST', data: { title: 'Variable linear practice', published: false, questions: [template] },
  });
  assert.equal(draft.status, 200, JSON.stringify(draft.data));
  const assign = () => request('/regents/tutor/assignments', {
    cookie: tutorCookie, method: 'POST', data: { quizId: draft.data.id, email: other.email },
  });
  const a = '/regents/assigned/' + (await assign()).data.id;
  const b = '/regents/assigned/' + (await assign()).data.id;
  const read = (path) => request(path, { cookie: otherCookie });
  const first = await read(a);
  assert.deepEqual(first.data.questions, (await read(a)).data.questions);
  assert.notEqual(first.data.questions[0].prompt, (await read(b)).data.questions[0].prompt);
  assert.equal('variation' in first.data.questions[0], false);
});

test('Algebra checker handles equivalent forms, inequality direction and domain changes', () => {
  const fixtures = [
    ['2(x+3)', '2x+6', undefined, true],
    ['2x=4', 'x=2', undefined, true],
    ['-2x>8', 'x<-4', undefined, true],
    ['x\\le -4', 'x<-4', undefined, false],
    ['x/x', '1', undefined, false],
    ['x^2+5x+6', '(x+2)(x+3)', 'factored', false],
    ['(x+3)(x+2)', '(x+2)(x+3)', 'factored', true],
    ['\\frac{14}{24}', '\\frac{7}{12}', undefined, true],
    ['0.3333333333333333', '\\frac{1}{3}', undefined, false],
    ['\\frac19', '\\frac{1}{9}', undefined, true],
    ['10i+11', '11+10i', undefined, true],
    ['i^{23}+i^{26}', '-1-i', undefined, true],
  ];
  for (const [input, key, form, correct] of fixtures) assert.equal(checkEquation(input, key, form).correct, correct, input);
  assert.equal(normalizeQuestions(diagnostic.questions).length, 10);
  assert.throws(() => normalizeQuestions([{
    ...diagnostic.questions[0], options: ['\\(x=2\\)', '\\(2x=4\\)', '\\(x=7\\)', '\\(x=8\\)'], answer: 0,
  }]), /equivalent/);
});

test('Public diagnostic grades all built-in answers without AI or revealing keys before scoring', async () => {
  const { status, data } = await request('/regents/public/' + diagnostic.id);
  assert.equal(status, 200);
  assert.equal(data.questions.some((question) => 'answer' in question || 'explanation' in question || 'rubric' in question), false);
  const responses = diagnostic.questions.map((question) => ({ answer: question.answer }));
  responses[3].answer = [[-2, 4], [4, 1]];
  const graded = await request('/regents/public/' + diagnostic.id + '/score', {
    method: 'POST', data: { revision: data.revision, responses },
  });
  assert.equal(graded.status, 200, JSON.stringify(graded.data));
  assert.equal(graded.data.length, 10);
  assert.ok(graded.data.every((item) => item.earned === item.autoAvailable));
  assert.equal(graded.data.reduce((sum, item) => sum + item.earned, 0), 10);
});

test('Quiz authoring, private assignments, immutable question versions and partial credit', async () => {
  const draft = { title: 'Linear inequalities', course: 'algebra-ii', published: false, questions: [diagnostic.questions[1]] };
  const save = (data, path = '', method = 'POST', cookie = tutorCookie) =>
    request('/regents/tutor/quizzes' + path, { cookie, method, data });
  assert.equal((await save(draft, '', 'POST', otherCookie)).status, 403);
  const created = await save(draft);
  assert.equal(created.status, 200, JSON.stringify(created.data));
  const quiz = created.data;
  assert.equal(quiz.course, 'algebra-ii');
  assert.equal((await request('/regents/public/' + quiz.id)).status, 404);
  const assignment = await request('/regents/tutor/assignments', {
    method: 'POST', cookie: tutorCookie, data: { quizId: quiz.id, email: student.email },
  });
  assert.equal(assignment.status, 200, JSON.stringify(assignment.data));
  const id = assignment.data.id;
  const path = '/regents/assigned/' + id;
  assert.equal((await request(path, { cookie: otherCookie })).status, 404);
  assert.equal((await request(path)).status, 401);
  const initial = await request(path, { cookie: studentCookie });
  assert.equal(initial.data.questions[0].answer, undefined);
  assert.equal(initial.data.course, 'algebra-ii');
  const updated = await save({ ...draft, course: 'algebra-i', revision: quiz.revision, title: 'Edited title', published: true }, '/' + quiz.id, 'PUT');
  assert.equal(updated.status, 200, JSON.stringify(updated.data));
  assert.equal((await request('/regents/public/' + quiz.id)).data.title, 'Edited title');
  assert.equal((await save({ ...draft, revision: quiz.revision }, '/' + quiz.id, 'PUT')).status, 409);
  const submit = (answer) => request(path + '/submit', {
    method: 'POST', cookie: studentCookie, data: { responses: [{ answer, work: 'Divide by -2 and flip the sign.' }] },
  });
  const graded = await submit('x\\le -4');
  assert.equal(graded.status, 200, JSON.stringify(graded.data));
  assert.equal(graded.data.title, draft.title);
  assert.equal(graded.data.course, 'algebra-ii');
  assert.equal(graded.data.result[0].earned, 1);
  assert.equal((await submit('x=5')).data.result[0].response.answer, 'x\\le -4');
  const tutorPath = '/regents/tutor/assignments/' + id;
  const review = await request(tutorPath, { cookie: tutorCookie });
  const result = await request(tutorPath, {
    method: 'PUT', cookie: tutorCookie,
    data: { version: review.data.reviewVersion, review: [{ earned: 2, comment: 'Correct inequality reversal.' }] },
  });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  const final = await request(path, { cookie: studentCookie });
  assert.equal(final.data.result[0].earned, 2);
  assert.equal(final.data.result[0].comment, 'Correct inequality reversal.');
  const erased = require('../services/account');
  assert.equal((await erased.exportData(student)).regentsAssignments.length, 1);
  await erased.eraseData(student.id);
  assert.equal((await request(tutorPath, { cookie: tutorCookie })).status, 404);
});

test('Algebra II sets cover the 2026 blueprint and score through the public quiz routes', async () => {
  const expected = [
    'N-RN.1 N-RN.2 N-CN.1 N-CN.2',
    'A-SSE.2 A-SSE.3a A-SSE.3c A-APR.2 A-APR.3 A-APR.6 A-CED.1 A-REI.1b A-REI.2 A-REI.4b A-REI.7b A-REI.11',
    'F-IF.3 F-IF.4 F-IF.6 F-IF.7c F-IF.7e F-IF.8b F-IF.9 F-BF.1a F-BF.1b F-BF.2 F-BF.3b F-BF.4a F-BF.5a F-BF.6 F-BF.7 F-LE.2 F-LE.4 F-LE.5 F-TF.1 F-TF.2 F-TF.4 F-TF.5 F-TF.8',
    'S-ID.4a S-ID.4b S-ID.6a S-IC.2 S-IC.3 S-IC.4 S-IC.6a S-IC.6b S-CP.1 S-CP.4 S-CP.7',
  ].join(' ').split(' ');
  const [mixed, ...topics] = algebraTwo;
  assert.deepEqual(new Set(topics.flatMap((quiz) => quiz.questions.map((question) => question.standard))), new Set(expected));
  assert.deepEqual(new Set(mixed.questions.map((question) => question.standard.split('.')[0])), new Set(expected.map((standard) => standard.split('.')[0])));
  const total = mixed.questions.reduce((sum, question) => sum + question.points, 0);
  for (const [category, min, max] of [['N', 4, 8], ['A', 30, 39], ['F', 38, 45], ['S', 14, 22]]) {
    const points = mixed.questions.filter((question) => question.standard.startsWith(category + '-'))
      .reduce((sum, question) => sum + question.points, 0);
    assert.ok(points * 100 / total >= min && points * 100 / total <= max, category);
  }
  const catalog = await request('/regents/public');
  const catalogTwo = catalog.data.filter((quiz) => quiz.course === 'algebra-ii');
  assert.deepEqual(new Set(catalogTwo.map((quiz) => quiz.id)), new Set(algebraTwo.map((quiz) => quiz.id)));
  assert.deepEqual(catalogTwo.filter((quiz) => quiz.stage).map((quiz) => quiz.order), topics.map((_, index) => index + 1));
  for (const quiz of algebraTwo) {
    normalizeQuestions(quiz.questions);
    const path = '/regents/public/' + quiz.id;
    const preview = await request(path);
    assert.equal(preview.data.course, 'algebra-ii');
    assert.ok(preview.data.questions.every((question) => question.standard && !('answer' in question)));
    const graded = await request(path + '/score', {
      method: 'POST', data: { revision: quiz.revision, responses: quiz.questions.map((question) => ({ answer: question.answer })) },
    });
    assert.equal(graded.status, 200, quiz.title);
    assert.ok(graded.data.every((item) => item.earned === item.autoAvailable), quiz.title);
  }
  const assignment = await request('/regents/tutor/assignments', {
    method: 'POST', cookie: tutorCookie, data: { quizId: mixed.id, email: other.email },
  });
  assert.equal(assignment.status, 200);
  const assigned = await request('/regents/assigned/' + assignment.data.id, { cookie: otherCookie });
  assert.equal(assigned.data.course, 'algebra-ii');
  assert.equal(assigned.data.questions.length, mixed.questions.length);
});

test('Premium gift and paid Stripe access are independent', async () => {
  const target = await User.create('regents-paid@example.test', 'unused');
  const expiry = Math.floor(Date.now() / 1000) + 3600;
  await db.execute({
    sql: "UPDATE Users SET plan='premium',billing_provider='stripe',premium_until=?,stripe_customer_id='cus_regents_fixture' WHERE id=?",
    args: [expiry, target.id],
  });
  const assignPlan = (plan) => request('/admin/users/' + target.id + '/plan', {
    method: 'POST', cookie: tutorCookie, data: { plan, password },
  });
  const gift = await assignPlan('premium');
  assert.equal(gift.status, 200, JSON.stringify(gift.data));
  assert.equal(gift.data.user.premiumGifted, true);
  assert.equal(gift.data.user.premiumSource, 'paid');
  const revoked = await assignPlan('free');
  assert.equal(revoked.data.user.premiumGifted, false);
  assert.equal(revoked.data.user.plan, 'premium');
  const paid = await User.findById(target.id);
  assert.equal(paid.stripe_customer_id, 'cus_regents_fixture');
  assert.equal(paid.premium_until, expiry);
  await assignPlan('premium');
  await User.updateFields(target.id, { plan: 'free', premium_until: 0 });
  const me = await request('/auth/me', { cookie: await session(target) });
  assert.equal(me.data.user.premiumSource, 'gifted');
});
