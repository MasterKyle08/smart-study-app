const algebraOne = require('./regentsDiagnostic');
const algebraTwo = require('./regentsAlgebraTwo');

const algebraOneTopics = [
  ['algebra-i-equations', 'Equations and inequalities', 'Linear equations, inequalities, and exact fractions.', [0, 1, 9]],
  ['algebra-i-functions', 'Systems and functions', 'Lines, intersections, and exponential growth.', [2, 3, 6, 8]],
  ['algebra-i-quadratics', 'Quadratics and data', 'Factoring, vertices, and measures of center.', [4, 5, 7]],
];

const stages = {
  'algebra-i': [
    ['Foundations', algebraOneTopics.map(([id]) => id)],
  ],
  'algebra-ii': [
    ['Foundations', ['exponents-complex', 'functions', 'quadratics-systems']],
    ['Expressions and models', ['polynomials', 'rational-radical', 'exponential-logarithmic', 'sequences-series']],
    ['Trigonometry', ['trigonometry', 'periodic-models']],
    ['Data and probability', ['probability', 'statistics', 'inference']],
  ],
};

function orderedQuizzes(course, quizzes, first) {
  const byId = new Map(quizzes.map((quiz) => [quiz.id, quiz]));
  let order = 1;
  return [
    { ...first, course, diagnostic: true },
    ...stages[course].flatMap(([stage, ids]) => ids.map((id) => {
      const quiz = byId.get(course === 'algebra-ii' ? course + '-' + id : id);
      if (!quiz) throw new Error('Missing Regents quiz in study path: ' + id);
      return { ...quiz, course, stage, order: order++ };
    })),
  ];
}

const algebraOneSets = algebraOneTopics.map(([id, title, description, indexes]) => ({
  id, title, description, published: true, revision: algebraOne.revision,
  questions: indexes.map((index) => algebraOne.questions[index]),
}));

module.exports = [
  ...orderedQuizzes('algebra-i', algebraOneSets, algebraOne),
  ...orderedQuizzes('algebra-ii', algebraTwo.slice(1), algebraTwo[0]),
];
