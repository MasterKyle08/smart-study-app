const quizzes = require('./regentsCatalog');
const workedExamples = require('./regentsWorkedExamples');
const algebraOne = require('./regentsAlgebraOneLessons')(workedExamples.example);
const { normalizeQuestions } = require('../utils/regentsContent');

// The checks use the same validated question format as Regents quizzes.
const math = (tex) => '\\(' + tex + '\\)';
const eq = (prompt, answer, explanation) => ({ type: 'equation', prompt, answer, explanation });
const pick = (prompt, answer, distractors, explanation) => ({
  type: 'choice', prompt, answer: 0, options: [answer, ...distractors], explanation,
});
const content = {
  'algebra-i-equations': [
    'Solve linear equations and inequalities and work with exact fractions.',
    'Expand parentheses before collecting like terms. Apply the same operation to both sides; reverse the inequality when multiplying or dividing by a negative number. For fractions, use a common denominator.',
    eq(String.raw`Solve \(5(x-2)=2x+8\). Enter an equation for x.`, 'x=6', 'Distribute, then collect terms to obtain ' + math('3x=18') + '.'),
    eq(String.raw`Solve \(-4x+3\le 11\).`, String.raw`x\ge -2`, 'Subtract 3 and divide by −4, reversing the inequality.'),
  ],
  'algebra-i-functions': [
    'Use slope, systems, and exponential rules to interpret functions.',
    'The slope gives change in height per unit of horizontal change. A system’s intersection satisfies both equations. In an exponential model the ratio between successive outputs is constant.',
    { type: 'point', prompt: String.raw`Plot the intersection of \(y=x+4\) and \(y=-x+2\).`, answer: [[-1,3]], explanation: 'Equate the right sides and solve for x; both lines then give y = 3.' },
    pick('Which multiplier represents a 12% decrease each year?', '0.88', ['0.12', '1.12', '1.88'], 'The new amount is 100% − 12% = 88% of the previous amount.'),
  ],
  'algebra-i-quadratics': [
    'Connect factoring and vertex form to quadratic graphs and choose measures of center.',
    String.raw`In \(x^2+bx+c\), look for two integers with sum \(b\) and product \(c\). The vertex of \(a(x-h)^2+k\) is \((h,k)\). For data with extreme values, the median depends on rank.`,
    { ...eq(String.raw`Factor \(x^2+x-20\) completely.`, '(x+5)(x-4)', 'The constants 5 and −4 add to 1 and multiply to −20.'), form: 'factored' },
    eq('Find the median of 1, 4, 5, 7, and 50.', '5', 'The third of five sorted values is 5.'),
  ],
  'algebra-ii-exponents-complex': [
    'Evaluate rational exponents and simplify products involving complex numbers.',
    String.raw`For positive \(a\), \(a^{m/n}=(\sqrt[n]{a})^m\); a negative exponent takes a reciprocal. Use \(i^2=-1\) and reduce powers of \(i\) in cycles of four.`,
    eq(String.raw`Evaluate \(81^{-3/4}\) exactly.`, String.raw`\frac{1}{27}`, 'The fourth root is 3. Cube it and take the reciprocal.'),
    eq(String.raw`Simplify \((1+2i)(4-i)\).`, '6+7i', String.raw`Multiply to get \(4+7i-2i^2=6+7i\).`),
  ],
  'algebra-ii-functions': [
    'Interpret functions, calculate average rate, and find inverses.',
    String.raw`Average rate on \([a,b]\) is \((f(b)-f(a))/(b-a)\). For a one-to-one function, its inverse reverses inputs and outputs. In context, include the units of both axes when interpreting a rate.`,
    eq(String.raw`Find the average rate of \(f(x)=x^2+1\) from \(x=1\) to \(x=4\).`, '5', String.raw`Compute \((17-2)/(4-1)=5\).`),
    pick(String.raw`Which is the inverse of \(f(x)=4x+8\)?`, math('(x-8)/4'), [math('4x-8'),math('(x+8)/4'),math('x/4-8')], 'Subtract 8, then divide by 4.'),
  ],
  'algebra-ii-quadratics-systems': [
    'Solve quadratic equations and find intersections of nonlinear systems.',
    String.raw`Completing the square uses \((b/2)^2\) when the leading coefficient is 1. For two equations giving \(y\), equate their expressions and substitute back for \(y\). A negative discriminant gives a complex conjugate pair.`,
    pick(String.raw`Which equation is equivalent to \(x^2+10x+21=0\)?`, math('(x+5)^2=4'), [math('(x+5)^2=21'),math('(x-5)^2=4'),math('(x+10)^2=4')], 'Add 25 to both sides after moving 21 to the right.'),
    { type: 'point', prompt: String.raw`Plot the intersection of \(y=x^2\) and \(y=9\) with positive x-coordinate.`, answer: [[3,9]], explanation: 'The two x-values are ±3, so the positive intersection is (3,9).' },
  ],
  'algebra-ii-polynomials': [
    'Factor polynomials and interpret zeros, multiplicity, and remainders.',
    String.raw`The remainder when dividing \(P(x)\) by \(x-r\) is \(P(r)\). At an even-multiplicity zero a graph touches and turns; at an odd-multiplicity zero it crosses. The leading term predicts the ends of the graph.`,
    eq(String.raw`Find the remainder when \(x^3-2x+4\) is divided by \(x+2\).`, '0', String.raw`Evaluate at \(-2\): \(-8+4+4=0\).`),
    pick(String.raw`Where does \(y=(x+4)^2(x-1)\) touch the x-axis and turn?`, math('x=-4'), [math('x=4'),math('x=1'),math('x=-1')], 'The factor with even multiplicity vanishes at −4.'),
  ],
  'algebra-ii-rational-radical': [
    'Track domain restrictions and check for extraneous roots.',
    'List excluded denominator values before clearing fractions. For radical equations, isolate the radical before squaring. Substitute all candidates into the original equation.',
    eq(String.raw`Enter the valid root of \(\sqrt{x+12}=x\).`, '4', 'Squaring gives candidates 4 and −3. Substitution eliminates −3.'),
    pick(String.raw`Which value is excluded from \(\frac{x^2-9}{x-3}\)?`, math('3'), [math('-3'), math('0'), math('9')], 'The original denominator is zero at 3 even after canceling.'),
  ],
  'algebra-ii-exponential-logarithmic': [
    'Identify growth factors, solve exponential equations, and interpret logarithms.',
    String.raw`In \(ab^t\), \(a\) is the initial amount and \(b\) is the multiplier per unit of time. \(\log_b M=p\) means \(b^p=M\). In \(y=\log_b(x-h)+k\), the domain is \(x>h\) and the asymptote is \(x=h\).`,
    eq(String.raw`In \(500(0.82)^t\), enter the percent decrease per unit of time as a number.`, '18', 'The factor retains 82%, so the decrease is 18%.'),
    pick(String.raw`Find the vertical asymptote of \(y=\log_3(x+5)-2\).`, math('x=-5'), [math('x=5'), math('y=-5'), math('y=-2')], 'The boundary occurs where the logarithm’s argument is zero.'),
  ],
  'algebra-ii-sequences-series': [
    'Distinguish arithmetic and geometric sequences and evaluate finite sums.',
    String.raw`An arithmetic sequence adds \(d\), so \(a_n=a_1+(n-1)d\). A geometric sequence multiplies by \(r\), so \(a_n=a_1r^{n-1}\). Sigma notation adds the indicated terms, including both endpoints.`,
    eq('For 7, 11, 15, …, find the eighth term.', '35', 'Add seven increments of 4 to the first term, 7.'),
    eq(String.raw`Evaluate \(\sum_{k=1}^{5}(3k-1)\).`, '40', 'Add 2 + 5 + 8 + 11 + 14.'),
  ],
  'algebra-ii-trigonometry': [
    'Use radians, reference angles, and unit-circle identities.',
    String.raw`On the unit circle a point at angle \(\theta\) is \((\cos\theta,\sin\theta)\), so \(\cos^2\theta+\sin^2\theta=1\). Arc length is \(r\theta\) for central angles measured in radians.`,
    eq(String.raw`Find the exact value of \(\tan(3\pi/4)\).`, '-1', 'The reference angle is π/4 and tangent is negative in Quadrant II.'),
    pick(String.raw`If \(\sin\theta=-3/5\) in Quadrant IV, what is \(\cos\theta\)?`, math('4/5'), [math('-4/5'),math('3/5'),math('-3/5')], 'The Pythagorean identity gives magnitude 4/5; cosine is positive in Quadrant IV.'),
  ],
  'algebra-ii-periodic-models': [
    'Read and build periodic models from their amplitude, midline, and period.',
    String.raw`For sine and cosine, amplitude is half the range, and the midline is the average of the maximum and minimum. The period of \(A\sin(B(x-h))+k\) is \(2\pi/|B|\). Tangent has period \(\pi/|B|\).`,
    eq(String.raw`Find the period of \(y=4\sin(\pi x/3)-1\).`, '6', 'Divide 2π by π/3.'),
    eq('A periodic height varies between 3 and 17 meters. Find the midline height.', '10', 'Average the minimum and maximum: (3 + 17)/2 = 10.'),
  ],
  'algebra-ii-probability': [
    'Calculate conditional probabilities and test independence.',
    String.raw`For \(P(A\mid B)\), restrict the denominator to cases in \(B\). Independence means \(P(A\mid B)=P(A)\) when \(P(B)>0\). For a union, add the probabilities and subtract their intersection once.`,
    eq('Of 36 students with a calculator, 15 also have a ruler. Given that a student has a calculator, find the probability they have a ruler.', String.raw`\frac{5}{12}`, 'Use 15 out of the 36 who meet the condition.'),
    eq(String.raw`If \(P(A)=0.5\), \(P(B)=0.3\) and \(P(A\cap B)=0.1\), find \(P(A\cup B)\).`, '0.7', 'Add 0.5 and 0.3, then subtract the overlap 0.1.'),
  ],
  'algebra-ii-statistics': [
    'Interpret regression predictions and standardized distances in a normal model.',
    String.raw`A standard score is \(z=(x-\mu)/\sigma\). Roughly 68% of a normal distribution is within one standard deviation of the mean and 95% within two. For regression, evaluate the fitted model at an input and interpret the predicted output in context.`,
    eq('Scores have mean 82 and standard deviation 4. Find the z-score for 76.', '-1.5', 'Subtract the mean and divide by 4.'),
    eq(String.raw`A regression predicts \(h(t)=-2t^2+12t+3\). Find \(h(4)\).`, '19', 'Substitute 4 to get −32 + 48 + 3.'),
  ],
  'algebra-ii-inference': [
    'Recognize valid study designs and use simulated variability to judge results.',
    'Random sampling helps justify generalizing to a population. Random assignment in a controlled experiment supports causal conclusions. In a simulation, compare results to the specified center and spread.',
    pick('Which design best supports a causal conclusion about a new study schedule?', 'Randomly assign students to two schedules and compare results.', ['Poll volunteers about schedules they prefer.', 'Compare two existing schools without assigning schedules.', 'Look only at students with high scores.'], 'Random assignment helps balance differences between the groups.'),
    eq('A simulation is centered at 0.62 with standard deviation 0.03. Find the upper boundary two standard deviations above the center.', '0.68', 'Add 2 × 0.03 to 0.62.'),
  ],
};

const checkIds = {
  'algebra-i-equations': ['linear-equation', 'inequality'],
  'algebra-i-functions': ['intersection', 'growth-factor'],
  'algebra-i-quadratics': ['factor', 'median'],
  'algebra-ii-exponents-complex': ['rational-power', 'complex-product'],
  'algebra-ii-functions': ['average-rate', 'inverse'],
  'algebra-ii-quadratics-systems': ['complete-square', 'intersection'],
  'algebra-ii-polynomials': ['remainder', 'multiplicity'],
  'algebra-ii-rational-radical': ['radical-root', 'excluded-value'],
  'algebra-ii-exponential-logarithmic': ['decay-percent', 'asymptote'],
  'algebra-ii-sequences-series': ['term', 'finite-sum'],
  'algebra-ii-trigonometry': ['exact-tangent', 'quadrant-cosine'],
  'algebra-ii-periodic-models': ['period', 'midline'],
  'algebra-ii-probability': ['conditional', 'union'],
  'algebra-ii-statistics': ['standard-score', 'regression'],
  'algebra-ii-inference': ['causal-design', 'simulation-bound'],
};
module.exports = quizzes.filter((quiz) => quiz.stage).map((quiz, index) => {
  const additions = algebraOne[quiz.id];
  const [goal, teaching, ...checks] = additions ? [additions.goal, additions.teaching, ...additions.checks] : content[quiz.id];
  const normalized = normalizeQuestions(checks.map((question) => ({ ...question, skill: quiz.title })));
  const ids = additions ? checks.map(({ id }) => id) : checkIds[quiz.id];
  return {
    id: quiz.id, quizId: quiz.id, course: quiz.course, stage: quiz.stage, order: quiz.order,
    title: quiz.title, goal,
    blocks: [{ id: 'concept', title: 'How it works', text: teaching }, ...(additions?.examples || workedExamples[quiz.id])],
    checks: normalized.map((question, position) => {
      if (question.type === 'choice') {
        const options = question.options.slice();
        const answer = (index + position) % options.length;
        options.splice(answer, 0, options.shift());
        return { ...question, id: ids[position], options, answer };
      }
      return { ...question, id: ids[position] };
    }),
  };
});
