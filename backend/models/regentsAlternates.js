const catalog = require('./regentsCatalog');
const { alternates: algebraOne } = require('./regentsAlgebraOne');
const { normalizeQuestions } = require('../utils/regentsContent');

const m = (value) => '\\(' + value + '\\)';
const choices = (prompt, options, explanation, graph) => ({
  prompt, options, answer: 0, explanation, graph,
});
const numeric = (prompt, options, explanation, graph) => choices(prompt, options.map(m), explanation, graph);
const answer = (prompt, answer, explanation, rubric) => ({ prompt, answer, explanation, rubric });
const work = (prompt, explanation, rubric) => ({ prompt, explanation, rubric });
const bank = {
  'algebra-i-equations': [
    numeric('Solve ' + m('4(x-3)=3x+2') + '.', ['14','10','2','-14'], 'Distribute to get 4x − 12 = 3x + 2, then isolate x.'),
    answer('Solve ' + m('-3x+2<14') + '. Enter an inequality and show your work.', 'x>-4', 'Subtract 2 and divide by −3, reversing the sign.', '1 point for a valid isolation step and reversing the inequality.'),
    answer('Find the exact value of ' + m('\\frac56-\\frac13') + '.', '\\frac12', 'Rewrite as 5/6 − 2/6.'),
  ],
  'algebra-i-functions': [
    answer('Plot the solution to ' + m('y=2x-1') + ' and ' + m('y=-x+8') + '. Show your work.', [[3,5]], 'Equate the expressions to get 3x = 9; substitute to find y = 5.', '1 point for a valid substitution or elimination step.'),
    answer('Graph ' + m('y=\\frac23x-2') + ' using two distinct points.', [[0,-2],[3,0]], 'Start at (0,−2); move right 3 and up 2.'),
    numeric('A population begins at 300 and grows 8% yearly. Which model gives its size after ' + m('t') + ' years?', ['300(1.08)^t','300(0.08)^t','300(0.92)^t','300+8t'], 'Each year the population is multiplied by 1.08.'),
    answer('If ' + m('f(x)=x^2+3x') + ', find ' + m('f(-2)') + '. Enter a number.', '-2', 'Substitute −2 to obtain 4 − 6.'),
  ],
  'algebra-i-quadratics': [
    answer('Factor ' + m('x^2+7x+10') + ' completely. Show your work.', '(x+2)(x+5)', 'The numbers 2 and 5 have product 10 and sum 7.', '1 point for correctly identifying the sum and product of the constants.'),
    numeric('Which point is the vertex of ' + m('f(x)=(x+1)^2-4') + '?', ['(-1,-4)','(1,-4)','(-1,4)','(1,4)'], 'The square vanishes at x = −1 and the output is −4.', { kind: 'quadratic', coefficients: [1,2,-3] }),
    choices('For 3, 5, 7, 9, and 40, which measure of center changes least if 40 is replaced by 60?', ['Median','Mean','Range','Maximum'], 'The middle value stays 7; the mean increases.'),
  ],
  'algebra-ii-exponents-complex': [
    numeric('For ' + m('a>0') + ', which equals ' + m('a^{3/4}') + '?', ['\\sqrt[4]{a^3}','\\sqrt[3]{a^4}','\\sqrt{a^3}','a^{1/4}'], 'The denominator is the root index.'),
    answer('Find the exact value of ' + m('32^{-2/5}') + '.', '\\frac14', 'The fifth root is 2. Square it and take the reciprocal.'),
    numeric('For positive x, simplify ' + m('\\sqrt[3]{x^2}\\sqrt{x}') + '.', ['x^{7/6}','x^{5/6}','x^{2/6}','x^{3/2}'], 'Add the exponents 2/3 and 1/2.'),
    numeric('Which equals ' + m('\\sqrt{-75}') + '?', ['5i\\sqrt3','3i\\sqrt5','-5\\sqrt3','75i'], 'Factor out −1 and the perfect square 25.'),
    answer('Simplify ' + m('(4-i)(2+4i)') + ' as a complex number.', '12+14i', 'Expand to obtain ' + m('8+14i-4i^2') + '.'),
    numeric('Evaluate ' + m('i^{19}+i^{24}') + '.', ['1-i','1+i','-1-i','-1+i'], 'The exponents have remainders 3 and 0 modulo 4.'),
  ],
  'algebra-ii-functions': [
    choices('The amount of ice remaining after t minutes has intercept (18,0). What does it mean?', ['No ice remains after 18 minutes.','There are 18 units of ice at time zero.','The ice melts at 18 units per minute.','No ice remains at time zero.'], 'The input is time and the output at 18 minutes is zero.'),
    answer('Find the average rate of change of ' + m('f(x)=\\sqrt{x+4}') + ' from x = 0 to x = 12.', '\\frac16', 'Subtract the outputs 4 − 2 and divide by 12.'),
    numeric('Find the x-intercept of ' + m('y=\\sqrt[3]{x+2}-1') + '.', ['(-1,0)','(1,0)','(-2,0)','(0,-1)'], 'Set y to zero and cube both sides to get x + 2 = 1.', { kind: 'cube-root', coefficients: [1,-2,-1] }),
    choices('Compare the average rates on [0,4] of ' + m('f(x)=\\sqrt{x+5}') + ' and g, where g(0) = 1 and g(4) = 4.', ['The rate of g is greater.','The rate of f is greater.','The rates are equal.','The rate of g is negative.'], 'Both denominators are 4, while the change 3 in g exceeds 3 − √5 in f.'),
    numeric('An odd function f passes through (8,3). Which point lies on ' + m('g(x)=f(2x)') + '?', ['(-4,-3)','(-4,3)','(-8,-3)','(16,3)'], 'Odd symmetry gives f(−8) = −3; use 2x = −8.'),
    numeric('Which is the inverse of ' + m('f(x)=3x^3-6') + '?', ['\\sqrt[3]{(x+6)/3}','\\sqrt[3]{(x-6)/3}','\\sqrt[3]{3x+6}','3\\sqrt[3]{x}+6'], 'Add 6, divide by 3, then take a cube root.'),
    answer('Let ' + m('R(x)=15x') + ' and ' + m('C(x)=2x^2+3x+7') + '. Write profit R − C as an expression.', '-2x^2+12x-7', 'Subtract every term of the cost from 15x.'),
  ],
  'algebra-ii-quadratics-systems': [
    numeric('Which equation has the same solutions as ' + m('x^2-10x+16=0') + '?', ['(x-5)^2=9','(x+5)^2=9','(x-10)^2=9','(x-5)^2=16'], 'Move 16 and add 25 to both sides.'),
    numeric('Solve ' + m('x^2-8x+25=0') + '.', ['x=4\\pm3i','x=-4\\pm3i','x=4\\pm9i','x=8\\pm3i'], 'Complete the square to get ' + m('(x-4)^2=-9') + '.'),
    work('Find both intersections of ' + m('y=x^2-2x') + ' and ' + m('y=x+4') + '. Show your work.', 'Equate the expressions and factor ' + m('(x-4)(x+1)=0') + '. The points are (−1,3) and (4,8).', '1 point for obtaining both x-values using a valid method; 1 point for both complete coordinates.'),
    numeric('For what x-values is ' + m('f(x)=x^2-9') + ' below ' + m('g(x)=0') + '?', ['-3<x<3','-9<x<9','x<-3','x>3'], 'The parabola is below the x-axis between its roots −3 and 3.', { kind: 'quadratic', coefficients: [1,0,-9] }),
    numeric('A ball’s height is ' + m('h(t)=-16t^2+40t+6') + ' feet. Which equation finds when it is 22 feet high?', ['-16t^2+40t-16=0','-16t^2+40t+22=0','-16t^2+40t+28=0','-16t^2+40t+6=0'], 'Set the model equal to 22 then subtract 22.'),
    numeric('What are the solutions of ' + m('3x^2+6x-2=0') + '?', ['x=-1\\pm\\sqrt{15}/3','x=1\\pm\\sqrt{15}/3','x=-1\\pm\\sqrt5/3','x=-1\\pm\\sqrt{15}'], 'The quadratic formula gives ' + m('(-6\\pm\\sqrt{60})/6') + '.'),
    work('Find the intersections of ' + m('x^2+y^2=25') + ' and ' + m('y=x-1') + '. Show your work.', 'Substitute and simplify to ' + m('(x-4)(x+3)=0') + '. The points are (4,3) and (−3,−4).', '1 point for correct substitution and x-values; 1 point for both coordinate pairs.'),
    numeric('For which x in the domain is ' + m('\\sqrt{x+1}<3') + '?', ['-1\\le x<8','-1<x\\le8','x<8','0\\le x<9'], 'The domain starts at −1; squaring the inequality gives x < 8.'),
  ],
  'algebra-ii-polynomials': [
    answer('Factor ' + m('x^3+3x^2-4x-12') + ' completely.', '(x+3)(x-2)(x+2)', 'Group to get ' + m('(x+3)(x^2-4)') + ' and use a difference of squares.'),
    numeric('Which is equivalent to ' + m('27x^3-8') + '?', ['(3x-2)(9x^2+6x+4)','(3x+2)(9x^2-6x+4)','(3x-2)(9x^2-6x+4)','(3x-2)(9x^2+6x-4)'], 'Apply the difference of cubes identity with a = 3x and b = 2.'),
    numeric('Which pair gives the zeros of ' + m('f(x)=3x^2-x-2') + '?', ['(-2/3,1)','(2/3,-1)','(-1/3,2)','(1/3,-2)'], 'The factors are (3x + 2)(x − 1).'),
    answer('Find the remainder when ' + m('P(x)=x^3-3x+2') + ' is divided by x − 2.', '4', 'Evaluate P(2) = 8 − 6 + 2.'),
    numeric('At which zero does ' + m('f(x)=\\frac12(x-2)^2(x+1)') + ' touch the x-axis and turn?', ['2','-2','-1','1'], 'The squared factor vanishes at 2.', { kind: 'polynomial', coefficients: [.5,-1.5,0,2] }),
    work('Sketch ' + m('g(x)=(x+2)(x-1)(x-4)') + ' on paper. Enter the x-intercepts and describe both ends.', 'The roots are −2, 1, and 4; the positive cubic goes down on the left and up on the right.', '1 point for the three intercepts; 1 point for both ends.'),
  ],
  'algebra-ii-rational-radical': [
    numeric('For x ≠ 3, rewrite ' + m('\\frac{5x-1}{x-3}') + ' as a constant plus a fraction.', ['5+\\frac{14}{x-3}','5-\\frac{14}{x-3}','5+\\frac4{x-3}','5+\\frac{15}{x-3}'], 'Write the numerator as 5(x − 3) + 14.'),
    choices('Divide ' + m('x^3+3x^2+5x+7') + ' by ' + m('x^2+2') + '. Which quotient and remainder result?', [m('x+3')+' and '+m('3x+1'),m('x+3')+' and '+m('5x+7'),m('x-3')+' and '+m('3x+1'),m('x+3')+' and '+m('3x-1')], 'Subtract ' + m('(x^2+2)(x+3)') + ' from the dividend.'),
    work('Solve ' + m('\\frac3{x-2}=\\frac4{x+1}') + '. Give the restrictions and explain why you may clear the denominators.', 'Exclude 2 and −1. Multiplying by the nonzero denominator product gives 3(x + 1) = 4(x − 2), hence x = 11.', '1 point for restrictions and multiplying by nonzero denominators; 1 point for x = 11.'),
    answer('Solve ' + m('\\sqrt{x+20}=x') + '. Enter the valid value and explain why the other candidate fails.', '5', 'The squared equation has candidates 5 and −4. Only 5 matches the nonnegative square root.', '1 point for rejecting −4 by checking the original equation or the principal root sign.'),
    choices('Which statement is true about ' + m('\\frac{x+2}{x-3}=\\frac5{x-3}') + '?', ['There is no solution.','The only solution is 3.','The only solution is −3.','Every real number is a solution.'], 'Clearing denominators yields x = 3, which is excluded.'),
  ],
  'algebra-ii-exponential-logarithmic': [
    numeric('Which equivalent form of ' + m('50(27)^{t/3}') + ' shows the per-unit multiplier?', ['50(3)^t','50(9)^t','50(27)^t','27(3)^t'], 'The cube root of 27 is 3.'),
    numeric('A sample begins at 120 grams and loses half its mass every four hours. Choose the model for hours t.', ['120(1/2)^{t/4}','120(1/2)^{4t}','120(1/4)^t','120(2)^{t/4}'], 'The number of half-life periods is t/4.'),
    numeric('Which equation is equivalent to ' + m('\\log_4(64)=3') + '?', ['4^3=64','3^4=64','4^{64}=3','64^3=4'], 'Raise the logarithm’s base to its output to recover its argument.'),
    numeric('What is the vertical asymptote of ' + m('y=\\log_3(x+2)') + '?', ['x=-2','x=2','y=-2','x=0'], 'The logarithm’s argument approaches zero at x = −2.', { kind: 'logarithmic', coefficients: [1,3,-2,0] }),
    numeric('An exponential f satisfies f(0) = 8, f(1) = 12, and f(2) = 18. Which is its rule?', ['8(1.5)^x','12(1.5)^x','8(2)^x','8(1.25)^x'], 'The initial value is 8 and the ratio is 1.5.'),
    work('An investment of $600 grows 5% yearly. When does the model reach $900? Use logs and round to a tenth of a year.', 'Solve ' + m('600(1.05)^t=900') + '. The time is ' + m('\\log(1.5)/\\log(1.05)\\approx8.3') + ' years.', '1 point for the equation; 1 point for a valid logarithm step and 8.3 years.'),
    choices('Which pair models principal P for t years at 6% compounded monthly and continuously, respectively?',
      [m('P(1.005)^{12t}')+'; '+m('Pe^{0.06t}'),m('P(1.06)^{12t}')+'; '+m('Pe^{0.06t}'),m('P(1.005)^t')+'; '+m('Pe^{0.005t}'),m('P(1.005)^{12t}')+'; '+m('Pe^{0.005t}')], 'Monthly uses 0.06/12 for 12t periods; continuous uses the annual rate in the exponent.'),
    answer('Value is modeled by ' + m('V(t)=18000(0.87)^t') + ' for years t. Enter the percent lost yearly as a number.', '13', 'The remaining fraction is 0.87, so 0.13 is lost.'),
    choices('Which statement describes ' + m('y=3^x-2') + '?', ['Its y-intercept is −1 and it approaches y = −2 on the left.','Its y-intercept is −2 and it approaches y = −1 on the left.','Its y-intercept is 1 and it approaches y = −2 on the right.','Its y-intercept is −1 and it approaches y = 0 on the left.'], 'At x = 0 the output is 1 − 2; far left the power tends to zero.', { kind:'exponential', coefficients:[1,3,0,-2] }),
  ],
  'algebra-ii-sequences-series': [
    numeric('If ' + m('a_1=8') + ' and each term is 4 less than the previous, find an explicit rule for n ≥ 1.', ['a_n=8-4(n-1)','a_n=8-4n','a_n=8+4(n-1)','a_n=4-8(n-1)'], 'The first term uses zero differences.'),
    choices('Which recursion gives 4, 20, 100, 500, …?', [m('a_1=4,\\ a_n=5a_{n-1}'),m('a_1=4,\\ a_n=a_{n-1}+5'),m('a_1=5,\\ a_n=4a_{n-1}'),m('a_1=4,\\ a_n=4a_{n-1}')], 'Start with 4 and multiply by 5 each step.'),
    numeric('Which sum is 4 + 9 + 14 + 19 + 24?', ['\\sum_{k=1}^5(5k-1)','\\sum_{k=1}^5(5k+4)','\\sum_{k=1}^4(5k-1)','\\sum_{k=1}^5(4k+1)'], 'The first term is 4 at k = 1, and the common difference is 5.'),
    answer('Evaluate ' + m('\\sum_{k=1}^{7}(3k-1)') + '.', '77', 'The sum is 3(28) − 7.'),
    work('Let S = 4 + 12 + 36 + 108. Write 3S, subtract S, and find S.', 'Subtracting cancels the middle terms: 2S = 324 − 4 = 320, so S = 160.', '1 point for the shifted sum and cancellation; 1 point for 160.'),
  ],
  'algebra-ii-trigonometry': [
    numeric('What is the unit-circle arc length subtended by ' + m('5\\pi/6') + ' radians?', ['5\\pi/6','\\pi/6','5\\pi/3','6\\pi/5'], 'Multiply the angle in radians by radius 1.'),
    numeric('Give cosine and sine, in that order, at ' + m('\\theta=7\\pi/6') + '.', ['(-\\sqrt3/2,-1/2)','(\\sqrt3/2,-1/2)','(-1/2,-\\sqrt3/2)','(-\\sqrt3/2,1/2)'], 'Use reference angle π/6 and both signs negative in Quadrant III.'),
    answer('Find ' + m('\\cot(5\\pi/4)') + ' exactly.', '1', 'Both sine and cosine are −√2/2, so their quotient is 1.'),
    numeric('Which identity holds for every real x?', ['\\cos(-x)=\\cos x','\\sin(-x)=\\sin x','\\cos(x+\\pi)=\\cos x','\\sin(x+\\pi)=\\sin x'], 'Cosine is even.'),
    answer('If ' + m('\\sin\\theta=8/17') + ' in Quadrant II, find the exact tangent.', '-\\frac{8}{15}', 'The negative cosine is −15/17; divide sine by cosine.'),
    work('Explain why ' + m('\\sin^2\\theta=1-\\cos^2\\theta') + ' using coordinates and radius on the unit circle.', 'The point (cos θ,sin θ) has distance 1 from the origin; square the distance equation and rearrange.', '1 point for coordinates and unit radius; 1 point for applying the distance equation and rearranging.'),
  ],
  'algebra-ii-periodic-models': [
    numeric('What is the period of ' + m('y=2\\cos(\\pi x/3)-1') + '?', ['6','3','2','\\pi/3'], 'Divide 2π by π/3.', { kind: 'cosine', coefficients: [2,Math.PI/3,0,-1] }),
    choices('Which describes ' + m('y=\\tan(2x)+1') + '?', ['Period π/2; y-intercept 1.','Period π; y-intercept 1.','Period π/2; y-intercept 0.','Period 2π; y-intercept −1.'], 'Tangent’s period is π/2 with this input scaling, and tan 0 + 1 = 1.', { kind: 'tangent', coefficients: [1,2,0,1] }),
    numeric('A float ranges from 1 to 9 meters, peaks at t = 2, and repeats every 6 seconds. Choose its height model.', ['5+4\\cos(\\pi(t-2)/3)','5+4\\sin(\\pi(t-2)/3)','5-4\\cos(\\pi(t-2)/3)','4+5\\cos(\\pi(t-2)/3)'], 'The midline is 5 and amplitude 4. Cosine at zero puts a peak at t = 2.'),
    answer('A signal repeats every 15 seconds. Enter its exact frequency in cycles per second.', '\\frac{1}{15}', 'Frequency is the reciprocal of the period.'),
    work('Sketch ' + m('y=3\\cos(\\pi x/2)+2') + ' for 0 ≤ x ≤ 4. Give the five integer-x key points and the midline.', 'The points are (0,5), (1,2), (2,−1), (3,2), and (4,5). The midline is y = 2.', '1 point for the five ordered points; 1 point for y = 2.'),
    work('A sensor reads 8 at t = 0, peaks at 13 at t = 2, reads 8 at t = 4, and has its minimum of 3 at t = 6. The cycle repeats every 8 seconds. Write a sine model and find the average rate from 2 to 6.', 'Use ' + m('y=8+5\\sin(\\pi t/4)') + '. The rate is (3 − 13)/(6 − 2) = −2.5 units per second.', '1 point each for midline/amplitude, period and phase, correct outputs for the rate, and the numerical rate.'),
  ],
  'algebra-ii-probability': [
    choices('Let A be owning a dog and B be owning a cat. What does ' + m('A\\cap B^c') + ' describe?', ['Owns a dog and no cat.','Owns both.','Owns only a cat.','Owns neither.'], 'The intersection requires being in A and in the complement of B.'),
    choices('A is bringing lunch, and B is buying lunch. What does ' + m('(A\\cup B)^c') + ' mean?', ['Neither brings nor buys lunch.','Both brings and buys lunch.','Brings lunch only.','Buys lunch only.'], 'The complement excludes everyone in either event.'),
    answer('Of morning students, 21 take the bus; of evening students, 14 do. Among bus riders, find the proportion attending in the evening.', '\\frac25', 'The denominator is the 35 bus riders, with 14 evening students.'),
    work('Of 80 people, 32 use a bike and 20 use the bus. Eight of the bus riders use a bike. Are the events independent? Show probabilities.', 'Yes. The probability of biking is 32/80 = 0.4, and given bus use it is 8/20 = 0.4.', '1 point for the two probabilities; 1 point for the correct comparison and conclusion.'),
    answer('If ' + m('P(A)=0.45,\\ P(B)=0.30,\\ P(A\\cap B)=0.20') + ', find ' + m('P(A\\cup B)') + '.', '0.55', 'Add the probabilities and subtract overlap once.'),
  ],
  'algebra-ii-statistics': [
    choices('Which is most consistent with a normal distribution?', ['One symmetric bell-shaped peak.','Two peaks of similar height.','A long right tail and short left tail.','A flat distribution with abrupt ends.'], 'A normal distribution is symmetric and unimodal with tapering tails.'),
    choices('A measurement has a normal distribution with mean 70 and standard deviation 4. Approximately what percent exceeds 76?', ['6.7%','15.9%','2.3%','93.3%'], 'The z-score is 1.5. The normal area above that value is about 0.0668.'),
    choices('A normal distribution has mean 30 and standard deviation 3. Roughly what percent lies between 27 and 33?', ['68%','95%','34%','99.7%'], 'The interval extends one standard deviation on each side.'),
    numeric('A quadratic regression predicts ' + m('h(t)=-3t^2+18t+2') + '. Find the prediction at t = 4.', ['26','20','24','122'], 'Substitute to get −48 + 72 + 2.'),
    work('Use exponential regression on (0,4.1), (1,8), (2,16.2), and (3,31.8). Give the coefficients of ' + m('y=ab^x') + ' to two decimals and describe the direction.', 'A log-linear exponential regression gives a ≈ 4.08 and b ≈ 1.98. It models growth.', '1 point for both coefficients rounded to two decimals; 1 point for recognizing growth.'),
    choices('At x = 1, 2, 4, and 8, y is 2, 16, 128, and 1024. Which model explains multiplication by 8 whenever x doubles?', ['Power with exponent 3.','Linear with slope 8.','Exponential with base 8.','Power with exponent 8.'], 'Doubling x multiplies x³ by 8, so the rule is y = 2x³.'),
    work('Fit a power regression ' + m('y=ax^b') + ' to (1,3), (2,12), (3,27), and (4,48). Predict y when x = 6.', 'The exact fit is y = 3x²; substitute 6 to get 108.', '1 point for the fitted equation; 1 point for 108.'),
  ],
  'algebra-ii-inference': [
    numeric('A simulated proportion has mean 0.55 and standard deviation 0.04. Which proportion is unusual by the two-standard-deviation rule?', ['0.65','0.60','0.53','0.49'], 'The ordinary range is 0.47 to 0.63.'),
    choices('Which design supports a causal conclusion about a different watering schedule?', ['Randomly assign otherwise comparable plants to schedules and measure growth.','Measure growth in two gardens already using different schedules.','Survey gardeners about their preferred schedule.','Use only plants with visible new growth.'], 'Random allocation makes systematic differences between groups less likely.'),
    choices('Students from a random sample report their weekly screen time. No screen time is assigned. What kind of study is this?', ['Sample survey','Randomized experiment','Census','Simulation'], 'Researchers asked a sample to report behavior without imposing a treatment.'),
    work('A sample estimate is 0.64 with simulated standard deviation 0.02. Use two standard deviations for an approximate 95% interval. Is 0.59 plausible by the rule?', 'The interval is [0.60, 0.68]. The value 0.59 falls outside it.', '1 point for both endpoints; 1 point for the justified conclusion.'),
    choices('Groups A and B have the same median, 82, and IQRs of 12 and 5. Which conclusion is supported?', ['The middle half of A is more spread out.','The middle half of B is more spread out.','Every value in A exceeds every value in B.','The groups have the same range.'], 'A has the larger interquartile range, with equal medians.'),
    work('A voluntary poll on a tutoring forum finds that most respondents earn high test scores. A headline claims tutoring causes higher scores for all students. Identify two problems.', 'Volunteers from the forum may not represent all students. The poll is observational and cannot establish causation.', '1 point for selection or response bias; 1 point for identifying the causal limitation.'),
  ],
};

const alternateFor = new Map();
for (const quiz of catalog.filter(({ diagnostic }) => !diagnostic)) {
  const entries = bank[quiz.id] || [];
  let alternatives;
  try {
    alternatives = normalizeQuestions(quiz.questions.map((question, index) => {
      const alternate = algebraOne.get(question) || entries[index];
      if (!alternate) throw new Error('Missing alternate for ' + question.skill);
      return { ...question, ...alternate };
    }));
  } catch (error) {
    throw new Error(quiz.id + ': ' + error.message, { cause: error });
  }
  quiz.questions.forEach((question, index) => alternateFor.set(question, alternatives[index]));
}
module.exports = alternateFor;
