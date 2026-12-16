const katex = require('katex');
const { bad, text } = require('./input');
const { answerKey, checkEquation, equivalent } = require('./regentsMath');

const TYPES = ['choice', 'equation', 'point', 'line', 'written'];
const graphSizes = {
  linear: 2, quadratic: 3, 'cube-root': 3,
  logarithmic: 4, exponential: 4, sine: 4, cosine: 4, tangent: 4,
};
const mathDelimiters = /(\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$)/g;

function validateLatex(value) {
  try {
    katex.renderToString(value, { trust: false, throwOnError: true, maxExpand: 50, maxSize: 12 });
  } catch {
    throw bad('Fix the LaTeX in the question, choices, answer, or solution.');
  }
}

function richText(value, label, max, optional = false) {
  const content = text(value, label, max, { optional }).trim();
  for (const match of content.matchAll(mathDelimiters)) validateLatex(match[2] ?? match[3] ?? match[4]);
  if (/\\[()[\]]|\$\$/.test(content.replace(mathDelimiters, ''))) throw bad('Close each math delimiter.');
  return content;
}

function integer(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw bad(label + ' must be between ' + min + ' and ' + max + '.');
  return value;
}

function numbers(value, count, limit, label) {
  if (!Array.isArray(value) || value.length !== count ||
      value.some((number) => typeof number !== 'number' || !Number.isFinite(number) || Math.abs(number) > limit)) {
    throw bad('Invalid ' + label + '.');
  }
  return value;
}

function graphPoints(value, count) {
  if (!Array.isArray(value) || value.length !== count) throw bad('Enter ' + count + ' graph point(s).');
  const points = value.map((point) => numbers(point, 2, 10, 'coordinate on the −10 to 10 grid'));
  if (count === 2 && points[0].every((value, index) => value === points[1][index])) throw bad('Choose two distinct points.');
  return points;
}

function normalizeGraph(graph) {
  if (graph == null) return undefined;
  const { kind } = graph;
  if (kind === 'scatter') {
    if (!Array.isArray(graph.points) || graph.points.length < 2 || graph.points.length > 40) {
      throw bad('A scatterplot needs between 2 and 40 points.');
    }
    return { kind, points: graph.points.map((point) => numbers(point, 2, 10, 'scatterplot coordinate')) };
  }
  const size = kind === 'polynomial' && Array.isArray(graph.coefficients) && [4, 5].includes(graph.coefficients.length)
    ? graph.coefficients.length
    : Object.hasOwn(graphSizes, kind) ? graphSizes[kind] : null;
  if (size === null) throw bad('Choose a supported graph type.');
  const coefficients = numbers(graph.coefficients, size, 100, 'graph coefficients');
  if (kind !== 'linear' && coefficients[0] === 0) throw bad('This graph needs a nonzero leading coefficient or scale.');
  if (['logarithmic', 'exponential'].includes(kind) && (coefficients[1] <= 0 || coefficients[1] === 1)) {
    throw bad('The log or exponential base must be positive and different from 1.');
  }
  if (['sine', 'cosine', 'tangent'].includes(kind) && coefficients[1] === 0) throw bad('The angle multiplier must be nonzero.');
  return { kind: graph.kind, coefficients };
}

function normalizeQuestion(question) {
  if (!question || !TYPES.includes(question.type)) throw bad('Choose a supported question type.');
  const { type } = question;
  const points = integer(question.points ?? 1, 'Available points', 1, 6);
  const workPoints = type === 'written'
    ? points
    : integer(question.workPoints ?? 0, 'Work points', 0, type === 'choice' ? 0 : points - 1);
  if (question.variation != null && question.variation !== '') {
    const { variationQuestion } = require('./regentsVariations');
    // Store a reproducible preview as the base question. The live instance is
    // generated once by the server when an attempt or assignment is created.
    const preview = variationQuestion({ ...question, points, workPoints }, question.variation, (min) => min);
    delete preview.variation;
    return { ...normalizeQuestion(preview), variation: question.variation };
  }
  const item = {
    type, points, workPoints,
    skill: text(question.skill, 'Skill', 100, { optional: false }).trim(),
    prompt: richText(question.prompt, 'Question', 2000),
    explanation: richText(question.explanation, 'Worked solution', 2500),
    rubric: richText(question.rubric, 'Rubric', 1200, !workPoints),
    graph: normalizeGraph(question.graph),
  };
  if (question.standard != null) item.standard = text(question.standard, 'Standard', 24).trim();
  if (type === 'choice') {
    if (!Array.isArray(question.options) || question.options.length !== 4) throw bad('Multiple choice questions need four choices.');
    item.options = question.options.map((option) => richText(option, 'Choice', 500));
    if (new Set(item.options.map((option) => option.toLowerCase().replace(/\s+/g, ''))).size !== 4) throw bad('Each choice must be distinct.');
    item.answer = integer(question.answer, 'Correct choice', 0, 3);
    // Where all choices are supported math, ensure equivalent choices cannot
    // create a second correct answer.
    const parsed = item.options.map((option) => {
      const math = [...option.matchAll(mathDelimiters)][0];
      if (!math || math[0] !== option) return null;
      try { return answerKey(math[2] ?? math[3] ?? math[4]); } catch { return null; }
    });
    if (parsed.some((option, index) => index !== item.answer && equivalent(option, parsed[item.answer]))) {
      throw bad('Multiple choices are equivalent to the answer key.');
    }
  }
  if (type === 'equation') {
    item.form = question.form ?? 'equivalent';
    if (!['equivalent', 'factored'].includes(item.form)) throw bad('Choose an answer form.');
    item.answer = text(question.answer, 'Math answer', 180, { optional: false }).trim();
    answerKey(item.answer, item.form);
    validateLatex(item.answer);
  }
  if (type === 'point' || type === 'line') {
    item.answer = graphPoints(question.answer, type === 'point' ? 1 : 2);
    if (item.graph) throw bad('Use a blank grid for point and line responses.');
  }
  return item;
}

function normalizeQuestions(questions) {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 35) throw bad('Add between 1 and 35 questions.');
  return questions.map((question, index) => {
    try { return normalizeQuestion(question); }
    catch (error) {
      if (error.statusCode !== 400) throw error;
      throw bad('Question ' + (index + 1) + ': ' + error.message);
    }
  });
}

function studentQuestion({ type, points, workPoints, skill, prompt, options, graph, form, standard }) {
  return { type, points, workPoints, skill, prompt, options, graph, form, standard };
}

function normalizeResponses(questions, responses) {
  if (!Array.isArray(responses) || responses.length !== questions.length) throw bad('Submit one response per question.');
  return questions.map((question, index) => {
    const response = responses[index];
    if (!response || typeof response !== 'object' || Array.isArray(response)) throw bad('Invalid response.');
    let answer = response.answer;
    if (answer == null || answer === '' || (Array.isArray(answer) && answer.length === 0)) answer = null;
    else if (question.type === 'choice') answer = integer(answer, 'Selected choice', 0, 3);
    else if (question.type === 'equation') answer = text(answer, 'Math answer', 180).trim() || null;
    else if (question.type === 'point' || question.type === 'line') answer = graphPoints(answer, question.type === 'point' ? 1 : 2);
    else answer = null;
    return { answer, work: text(response.work, 'Student work', 2400).trim() };
  });
}

function matchesGraph(question, points) {
  const [[x1, y1], [x2, y2] = []] = question.answer;
  if (question.type === 'point') return Math.abs(points[0][0] - x1) < 1e-8 && Math.abs(points[0][1] - y1) < 1e-8;
  return points.every(([x, y]) => Math.abs((y - y1) * (x2 - x1) - (x - x1) * (y2 - y1)) < 1e-8);
}

function verifyDraftKey(question) {
  const expressions = [...question.prompt.matchAll(mathDelimiters)]
    .map((match) => match[2] ?? match[3] ?? match[4]);
  let key = question.answer;
  if (question.type === 'choice') {
    const option = question.options[question.answer];
    const match = [...option.matchAll(mathDelimiters)][0];
    key = match?.[0] === option ? match[2] ?? match[3] ?? match[4] : null;
  }
  if (typeof key !== 'string' || expressions.length !== 1) return;
  const beginsWithSolve = /^solve\b/i.test(question.prompt);
  const beginsWithFactor = /^factor\b/i.test(question.prompt);
  if (!beginsWithSolve && !beginsWithFactor) return;
  let expression;
  let answer;
  try {
    expression = answerKey(expressions[0]);
    answer = answerKey(key, question.form);
  } catch (error) {
    if (error.statusCode === 400) return;
    throw error;
  }
  if (beginsWithSolve && (!expression.relation || !answer.relation)) return;
  if (beginsWithFactor && (expression.relation || answer.relation)) return;
  if (!equivalent(expression, answer)) throw bad('The answer key does not match the math in the draft question.');
}

function results(questions, responses, review = {}) {
  return questions.map((question, index) => {
    const response = responses[index];
    const available = question.points - question.workPoints;
    let autoPoints = 0;
    let unsupported = false;
    if (response.answer != null) {
      let correct;
      if (question.type === 'equation') {
        const check = checkEquation(response.answer, question.answer, question.form);
        correct = check.correct;
        unsupported = !check.supported;
      } else if (question.type === 'choice') correct = response.answer === question.answer;
      else correct = matchesGraph(question, response.answer);
      autoPoints = correct ? available : 0;
    }
    const graded = review[index];
    return {
      ...studentQuestion(question), response, autoPoints, autoAvailable: available, unsupported,
      earned: graded?.earned ?? autoPoints,
      reviewed: Boolean(graded), comment: graded?.comment || '',
      answer: question.answer, explanation: question.explanation, rubric: question.rubric,
    };
  });
}

module.exports = { normalizeQuestions, studentQuestion, normalizeResponses, results, verifyDraftKey };
