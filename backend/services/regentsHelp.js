const { randomUUID } = require('node:crypto');
const { bad, text } = require('../utils/input');
const aiJob = require('./aiJob');
const regents = require('./regents');
const { lessonFor } = require('./regentsLessons');

const strategies = [
  [/exponent|radical|logarithm|decay|compound/i, 'Write the rule that connects the given base, power, or root to the quantity you need.'],
  [/trig|angle|sine|sinusoid|frequency|unit.circle|period|tangent|radian/i, 'Mark the reference angle or repeating interval first. Then decide which part of it the question is asking for.'],
  [/probabilit|event|complement|independen/i, 'Write down which outcomes are eligible for your denominator and which of those count toward your numerator.'],
  [/simulat|interval|normal|data|regression|distribution|study|survey/i, 'Identify the parameter or statistic the question gives you and what population, interval, or input it refers to.'],
  [/factor|polynom|remainder|quadratic|zero/i, 'Write an equivalent form that makes the relevant roots, factors, or substitution easier to see.'],
  [/slope|graph|system|intersect|function|equation|rate/i, 'Identify the quantities that must be equal or change together. Write that relationship before simplifying.'],
];

function hintChoices(question) {
  const first = strategies.find(([pattern]) => pattern.test(question.skill))?.[1];
  return [
    first || 'Name the quantity you are solving for and write one relationship from the information given.',
    question.graph || question.type === 'point' || question.type === 'line'
      ? 'Use the scale on both axes and check which coordinates must satisfy the conditions in the prompt.'
      : 'Try rewriting the given information in a table or equation, keeping the units and any restrictions.',
    'Work through one small step, then compare it with the original prompt to check whether it preserves the conditions.',
  ];
}

function messages(body) {
  const query = text(body?.message, 'Message', 800, { optional: false }).trim();
  const history = body?.history ?? [];
  if (!Array.isArray(history) || history.length > 6) throw bad('Use at most six previous messages.');
  const prior = history.map((entry) => {
    if (!['student', 'tutor'].includes(entry?.role)) throw bad('Invalid chat history.');
    return { role: entry.role, text: text(entry.text, 'Chat message', 1000, { optional: false }) };
  });
  return { query, prior };
}

async function lessonChat(req) {
  const lesson = lessonFor(req.params.id);
  const { query, prior } = messages(req.body);
  const blockId = text(req.body?.blockId, 'Lesson section', 40);
  const block = lesson.blocks.find(({ id }) => id === blockId);
  if (blockId && !block) throw bad('Choose a section in this lesson.');
  const excerpt = text(req.body?.excerpt, 'Selected text', 500).trim();
  const blocks = block ? [block] : lesson.blocks.map(({ id, title, text }) => ({ id, title, text }));
  const context = { title: lesson.title, goal: lesson.goal, blocks };
  return aiJob.run(req, async ({ premium }) => ({
    reply: await require('./ai').replyToRegents({ mode: 'lesson', context, query, prior, excerpt }, { premium }),
  }), { action: true });
}

async function quizHelp(req, info, mode) {
  const scope = info.assigned ? 'assignment' : 'public';
  const key = [scope, info.id, info.index];
  const { questions, submitted, client, expires } = await regents.assistanceAttempt({
    ...info, userId: req.user.id,
  });
  const question = questions[info.index];
  if (!question) throw bad('Choose a question from this quiz.');
  if (mode === 'review') {
    if (!submitted) throw bad('Submit the quiz to chat about the solution.');
    const { query, prior } = messages(req.body);
    const context = {
      prompt: question.prompt, skill: question.skill, graph: question.graph,
      key: question.type === 'choice' ? question.options[question.answer] : question.answer,
      solution: question.explanation,
    };
    return aiJob.run(req, async ({ premium }) => ({
      reply: await require('./ai').replyToRegents({ mode, context, query, prior }, { premium }),
    }), { action: true });
  }
  if (submitted) throw bad('Use the results page to discuss this question.');
  const now = Date.now();
  const claim = randomUUID();
  const reservation = await client.execute({
    sql: `INSERT INTO RegentsHints(scope,attempt_id,question,claim,expires) VALUES(?,?,?,?,?)
          ON CONFLICT(scope,attempt_id,question) DO UPDATE SET claim=excluded.claim,expires=excluded.expires
          WHERE RegentsHints.reply IS NULL AND RegentsHints.expires<=?`,
    args: [...key, claim, now + 120000, now],
  });
  if (!reservation.rowsAffected) {
    const { rows } = await client.execute({
      sql: 'SELECT reply FROM RegentsHints WHERE scope=? AND attempt_id=? AND question=?', args: key,
    });
    if (rows[0]?.reply) return { reply: rows[0].reply };
    throw Object.assign(new Error('A hint is already loading. Please wait and try again.'), { statusCode: 409 });
  }
  try {
    const context = { prompt: question.prompt, skill: question.skill, graph: question.graph };
    const options = hintChoices(question);
    const result = await aiJob.run(req, async ({ premium }) => ({
      reply: await require('./ai').replyToRegents({ mode: 'hint', context, options }, { premium }),
    }), { action: true });
    await client.execute({
      sql: 'UPDATE RegentsHints SET reply=?, expires=? WHERE scope=? AND attempt_id=? AND question=? AND claim=?',
      args: [result.reply, expires || Number.MAX_SAFE_INTEGER, ...key, claim],
    });
    return result;
  } catch (error) {
    await client.execute({
      sql: 'DELETE FROM RegentsHints WHERE scope=? AND attempt_id=? AND question=? AND claim=? AND reply IS NULL',
      args: [...key, claim],
    }).catch(() => {});
    throw error;
  }
}

module.exports = { lessonChat, quizHelp };
