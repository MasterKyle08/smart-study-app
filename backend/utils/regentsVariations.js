const { randomInt } = require('node:crypto');
const { bad } = require('./input');

const labels = {
  linear: 'Solve a linear equation',
  quadratic: 'Factor an integer-root quadratic',
  conditional: 'Find conditional probability from counts',
};
const m = (tex) => '\\(' + tex + '\\)';
const signed = (value) => value < 0 ? String(value) : '+' + value;

function variationQuestion(question, kind, draw = randomInt) {
  if (!Object.hasOwn(labels, kind)) throw bad('Choose a supported number template.');
  if (!['equation', 'choice'].includes(question.type) || question.graph) {
    throw bad('Number templates require an equation or multiple-choice question without a graph.');
  }
  if (kind !== 'quadratic' && question.form === 'factored') throw bad('Use the equivalent answer form for this template.');
  const out = { ...question, form: 'equivalent' };
  let options;
  if (kind === 'linear') {
    const coefficient = draw(2, 10);
    const root = draw(2, 13);
    const offset = draw(2, 20);
    out.prompt = 'Solve ' + m(coefficient + 'x+' + offset + '=' + (coefficient * root + offset)) + '. Enter an equation for x.';
    out.explanation = 'Subtract ' + offset + ' from both sides, then divide by ' + coefficient + ' to obtain ' + m('x=' + root) + '.';
    out.rubric = 'Award the work points for isolating the variable with valid operations.';
    options = [root, -root, root + 1, root + 2].map((n) => 'x=' + n);
  } else if (kind === 'quadratic') {
    const left = draw(-9, 0);
    const right = draw(1, 10);
    out.prompt = 'Factor ' + m('x^2' + (left + right ? signed(left + right) + 'x' : '') + signed(left * right)) + ' completely.';
    out.explanation = 'The constants ' + left + ' and ' + right + ' add to ' + (left + right) + ' and multiply to ' + (left * right) + '.';
    out.rubric = 'Award the work points for identifying a pair with the correct product and sum.';
    out.form = 'factored';
    options = [[left,right],[-left,-right],[left,-right],[-left,right]].map(([a,b]) => '(x' + signed(a) + ')(x' + signed(b) + ')');
    if (left === -right) options[1] = '(x' + signed(left - 1) + ')(x' + signed(right + 1) + ')';
  } else {
    const total = draw(14, 41);
    const both = draw(3, total - 2);
    const others = draw(4, 16);
    out.prompt = 'Of ' + total + ' bus riders, ' + both + ' are seniors. Another ' + others +
      ' seniors arrive by car. Given that a student rides the bus, what is the probability that the student is a senior?';
    out.explanation = 'Divide the number of seniors on the bus by the number of bus riders: ' + m('\\frac{' + both + '}{' + total + '}') + '.';
    out.rubric = 'Award the work points for identifying the bus riders as the restricted sample space.';
    options = [[both,total],[both+1,total],[total-both,total],[both,total+others]]
      .map(([numerator,denominator]) => '\\frac{' + numerator + '}{' + denominator + '}');
    if (total - both === both || total - both === both + 1) options[2] = '\\frac{' + (both - 1) + '}{' + total + '}';
  }
  if (question.type === 'choice') {
    const correct = draw(0, 4);
    const [key, ...distractors] = options;
    distractors.splice(correct, 0, key);
    return { ...out, options: distractors.map(m), answer: correct };
  }
  return { ...out, answer: options[0] };
}

module.exports = { labels, variationQuestion };
