const express = require('express');
const { randomUUID } = require('node:crypto');
const auth = require('../middleware/auth');
const regents = require('../services/regents');
const lessons = require('../services/regentsLessons');
const help = require('../services/regentsHelp');
const released = require('../models/regentsReleasedExams');
const regentsBooklets = require('../services/regentsBooklets');
const aiJob = require('../services/aiJob');
const { text, bad } = require('../utils/input');
const { normalizeQuestions } = require('../utils/regentsContent');
const { labels } = require('../utils/regentsVariations');

const router = express.Router();

const route = (handler) => async (req, res) => {
  try {
    res.json(await handler(req, res));
  } catch (error) {
    if (!error.statusCode) console.error('[regents]', error.message);
    res.status(error.statusCode || 500).json({
      message: error.statusCode ? error.message : 'Regents practice is unavailable. Try again.',
      code: error.code,
    });
  }
};

const browserCookie = 'ss_regents';
function practiceBrowser(req) {
  const id = req.cookies?.[browserCookie];
  return typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id) ? id : null;
}
function questionIndex(value) {
  if (!/^(0|[1-9]\d?)$/.test(value)) throw bad('Choose a question.');
  return Number(value);
}
function quizHelp(assigned, mode) {
  return route((req) => help.quizHelp(req, {
    assigned, id: req.params.attempt, quizId: req.params.id,
    browser: practiceBrowser(req), index: questionIndex(req.params.question),
  }, mode));
}

router.get('/public', route(regents.listPublic));
router.get('/public/:id', route((req) => regents.readPublic(req.params.id)));
router.post('/public/:id/score', route((req) => regents.runPublic(req.params.id, req.body)));
router.post('/public/:id/attempts', route(async (req, res) => {
  const browser = practiceBrowser(req) || randomUUID();
  const quiz = await regents.startPublic(req.params.id, browser, text(req.body?.previousId, 'Previous attempt', 36));
  res.cookie(browserCookie, browser, { path: '/api/regents', sameSite: 'lax', httpOnly: true,
    secure: process.env.NODE_ENV === 'production', maxAge: regents.publicExpiry });
  return quiz;
}));
router.get('/public/:id/attempts/:attempt', route((req) => regents.resumePublic(req.params.id, req.params.attempt, practiceBrowser(req))));
router.post('/public/:id/attempts/:attempt/submit', route((req) => regents.submitPublic(req.params.id, req.params.attempt, practiceBrowser(req), req.body)));
router.get('/lessons', route(lessons.list));
router.get('/exams', route(released.list));
router.get('/exams/:id', route((req) => released.read(req.params.id)));
router.get('/exams/:id/booklet', async (req, res) => {
  try {
    const pdf = await regentsBooklets.load(released.booklet(req.params.id));
    res.attachment('regents-' + req.params.id + '.pdf').set('Cache-Control', 'public, max-age=3600').send(pdf);
  } catch (error) {
    const status = error.statusCode || 502;
    res.status(status).json({ message: status === 404 ? error.message : 'The NYSED booklet is temporarily unavailable.' });
  }
});
router.post('/exams/:id/score', route((req) => released.score(req.params.id, req.body)));
router.get('/lessons/:id', route((req) => lessons.read(req.params.id)));
router.post('/lessons/:id/check/:check', route(async (req) => {
  const user = await auth.userFromRequest(req);
  return lessons.check(req.params.id, req.params.check, req.body, user && !user.isBanned && !Number(user.is_banned) ? user.id : null);
}));

// Anonymous AI requests receive the same sign-in response as other AI pages.
router.post(['/lessons/:id/chat', '/public/:id/attempts/:attempt/:mode(hint|review)/:question',
  '/assigned/:attempt/:mode(hint|review)/:question'], (req, res, next) => {
  if (!auth.getTokenFromRequest(req)) return res.status(401).json({ code: 'AI_SIGN_IN_REQUIRED', message: 'Sign in to use AI assistance.' });
  next();
});
router.use(auth);
router.get('/progress', route((req) => lessons.progress(req.user.id)));
router.post('/lessons/:id/chat', aiJob.attachSignal, route(help.lessonChat));
router.post('/public/:id/attempts/:attempt/hint/:question', aiJob.attachSignal, quizHelp(false, 'hint'));
router.post('/public/:id/attempts/:attempt/review/:question', aiJob.attachSignal, quizHelp(false, 'review'));
router.get('/assigned', route((req) => regents.listAssignments(req.user.id, 'student')));
router.get('/assigned/:id', route((req) => regents.readAssignment(req.params.id, req.user.id, 'student')));
router.post('/assigned/:id/submit', route((req) => regents.submitAssignment(req.params.id, req.user.id, req.body)));
router.post('/assigned/:attempt/hint/:question', aiJob.attachSignal, quizHelp(true, 'hint'));
router.post('/assigned/:attempt/review/:question', aiJob.attachSignal, quizHelp(true, 'review'));

router.use('/tutor', auth.requireAdminSession);
router.get('/tutor/quizzes', route(async (req) => ({
  quizzes: await regents.listDrafts(req.user.id), presets: regents.builtIn(), variationLabels: labels,
})));
router.post('/tutor/variation-preview', route((req) => normalizeQuestions([req.body])[0]));
router.get('/tutor/quizzes/:id', route((req) => regents.readDraft(req.user.id, req.params.id)));
router.post('/tutor/quizzes', route((req) => regents.saveQuiz(req.user.id, null, req.body)));
router.put('/tutor/quizzes/:id', route((req) => regents.saveQuiz(req.user.id, req.params.id, req.body)));
router.post('/tutor/generate', aiJob.attachSignal, route(async (req) => {
  const { generateRegentsDraft } = require('../services/ai');
  const topic = text(req.body?.topic, 'Skill or topic', 200, { optional: false }).trim();
  const type = req.body?.type;
  const difficulty = req.body?.difficulty;
  const course = regents.courseCode(req.body?.course);
  if (!['choice', 'equation', 'point', 'line', 'written'].includes(type)) throw bad('Choose a question type.');
  if (!['easy', 'medium', 'hard'].includes(difficulty)) throw bad('Choose a difficulty.');
  return aiJob.run(req, async ({ premium }) => ({
    question: await generateRegentsDraft({ topic, type, difficulty, course }, { premium }),
  }), { action: true });
}));
router.get('/tutor/assignments', route((req) => regents.listAssignments(req.user.id, 'tutor')));
router.post('/tutor/assignments', route((req) => regents.assignQuiz(req.user.id, req.body)));
router.get('/tutor/assignments/:id', route((req) => regents.readAssignment(req.params.id, req.user.id, 'tutor')));
router.put('/tutor/assignments/:id', route((req) => regents.saveReview(req.params.id, req.user.id, req.body)));

module.exports = router;
