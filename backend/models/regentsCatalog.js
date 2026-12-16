const algebraOne = require('./regentsAlgebraOne');
const algebraTwo = require('./regentsAlgebraTwo');

const stages = {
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

module.exports = [
  ...algebraOne.quizzes,
  ...orderedQuizzes('algebra-ii', algebraTwo.slice(1), algebraTwo[0]),
];
