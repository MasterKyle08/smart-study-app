const catalog = require('./regentsCatalog');
const { bad } = require('../utils/input');

// Each entry is a booklet page followed by its primary practice topic.
// The mapping links to original lessons without transcribing the test items.
const topics = {
  e: 'equations', n: 'numbers', m: 'modeling', p: 'polynomials', s: 'functions',
  q: 'quadratics', j: 'quadratic-solving', f: 'function-notation', x: 'exponentials',
  d: 'distributions', r: 'data-models', a: 'absolute-value', b: 'exponent-rules',
};
const questionMap = (rows) => rows.trim().split(/\s+/).map((entry, index) => ({
  number: index + 1, page: Number(entry.slice(0, -1)),
  lessonId: 'algebra-i-' + topics[entry.at(-1)],
  credits: index < 30 ? 2 : index < 34 ? 4 : 6,
}));

const records = [
  ['august-2026', 'August 2026', '826/algone-82026',
    '311243242244134231114434',
    '2x 2e 2s 2m 3x 3p 3r 4q 4e 4p 4f 4n 5n 5f 5p 6b 6j 6d 7f 7a 7f 8q 8p 8p 9r 10m 11e 12f 13j 14n 15r 16s 17q 18j 19s'],
  ['june-2026', 'June 2026', '626/algone-62026',
    '123233212432244143244133',
    '2f 2e 2p 2f 3b 3p 3x 3r 4m 4f 4p 4x 5s 5r 5j 5a 6e 6d 6p 6x 7n 7j 7q 7n 8p 9a 10e 11m 12f 13n 14q 15j 16r 17s 18s'],
  ['june-2025', 'June 2025', '625/algone-62025',
    '324341142321343111214143',
    '2n 2q 2x 3d 3p 3p 4f 4e 4a 5s 5j 5d 6f 6n 6b 6n 7m 7f 7f 8m 8e 8x 9q 9n 10r 11e 12p 13f 14s 15p 16j 17j 18r 19j 20s'],
].map(([id, title, path, key, rows]) => {
  const base = 'https://www.nysedregents.org/algebraone/' + path;
  return {
    id, title, key, booklet: base + '-exam.pdf', pages: id === 'june-2025' ? 28 : 24, questions: questionMap(rows),
    materials: { scoringKey: base + '-sk.pdf', ratingGuide: base + '-rg.pdf',
      modelResponses: base + '-mrs.pdf', conversion: base + '-cc.pdf' },
  };
});
const lessons = new Map(catalog.filter(({ stage }) => stage).map(({ id, title }) => [id, title]));

function exam(id) {
  const record = records.find((item) => item.id === id);
  if (!record) throw Object.assign(new Error('Released exam was not found.'), { statusCode: 404 });
  return record;
}
function score(id, body) {
  const { key, questions, materials } = exam(id);
  const answers = body?.answers;
  if (!Array.isArray(answers) || answers.length !== 24 ||
      answers.some((value) => value !== null && ![1, 2, 3, 4].includes(value))) throw bad('Enter an answer or leave a blank for each of the 24 questions.');
  const items = questions.map(({ lessonId, ...question }, index) => {
    const result = { ...question, lessonId, topic: lessons.get(lessonId) };
    if (index >= key.length) return result;
    const correct = Number(key[index]);
    return { ...result, answer: answers[index], correct, earned: answers[index] === correct ? question.credits : 0 };
  });
  return { items, materials, earned: items.reduce((total, { earned }) => total + (earned || 0), 0), possible: 48, written: 34 };
}

module.exports = {
  list: () => records.map(({ id, title }) => ({ id, title })),
  booklet: (id) => exam(id).booklet,
  read: (id) => {
    const { title, booklet, pages, questions } = exam(id);
    return { id, title, booklet, pages, questions: questions.map(({ lessonId, ...question }) => question) };
  },
  score,
};
