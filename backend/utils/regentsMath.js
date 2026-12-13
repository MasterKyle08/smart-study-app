const { ComputeEngine } = require('@cortex-js/compute-engine');
const { bad } = require('./input');
const engine = new ComputeEngine();
const relations = new Set(['Equal', 'Less', 'LessEqual', 'Greater', 'GreaterEqual']);
const includesPower = (node) => Array.isArray(node) && (node[0] === 'Power' || node.slice(1).some(includesPower));
const hasImaginaryUnit = (node) => node === 'i' || (Array.isArray(node) && node.slice(1).some(hasImaginaryUnit));

// Parse a limited, bounded subset. In particular, variable denominators can
// change the domain even when two expressions simplify to the same result.
function parse(latex) {
  if (typeof latex !== 'string' || !latex.trim() || latex.length > 180) return null;
  const source = latex.replace(/−/gu, '-').replace(/≤/gu, '\\le ').replace(/≥/gu, '\\ge ')
    .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
    .replace(/\\frac\s*(\d)\s*(\d)(?!\d)/g, '\\frac{$1}{$2}');
  if (/\\(?!frac\b|dfrac\b|tfrac\b|sqrt\b|left\b|right\b|cdot\b|times\b|div\b|leq?\b|geq?\b|lt\b|gt\b|,|;|!| )|[^0-9a-zA-Z\\{}()[\].+\-*/^=<> ,;!]/u.test(source)) return null;
  const raw = engine.parse(source, { form: 'raw' });
  if (!raw.isValid) return null;
  const ast = raw.json;
  const nodes = Array.isArray(ast) && relations.has(ast[0]) ? ast.slice(1) : [ast];
  if (nodes.length > 2 || nodes.some((node) => degree(node) === null)) return null;
  if (hasImaginaryUnit(ast) && (nodes.length === 2 || degree(ast) !== 0)) return null;
  const expression = engine.parse(source);
  if (!expression.isValid || nodes.length === 2 && expression.ops?.length !== 2) return null;
  return { ast, expression, relation: nodes.length === 2 ? ast[0] : null };
}

function degree(node, depth = 0) {
  if (depth > 10) return null;
  if (typeof node === 'number') return Number.isFinite(node) && Math.abs(node) <= 1e8 ? 0 : null;
  if (node === 'x' || node === 'y') return 1;
  if (node === 'i') return 0;
  if (!Array.isArray(node) || node.length < 2 || node.length > 12) return null;
  const [op, ...args] = node;
  const degrees = args.map((arg) => degree(arg, depth + 1));
  if (degrees.includes(null)) return null;
  if (['Add', 'Subtract', 'Negate', 'Delimiter'].includes(op)) return Math.max(...degrees);
  if (op === 'Divide' || op === 'Rational') {
    if (degrees.length !== 2 || degrees[1] !== 0) return null;
    const numeric = engine.box(args[1]).N();
    return Number.isFinite(numeric.re) && numeric.re !== 0 && numeric.im === 0 ? degrees[0] : null;
  }
  if (op === 'Sqrt' && degrees.length === 1 && degrees[0] === 0) {
    const radicand = engine.box(args[0]).N();
    return radicand.im === 0 && radicand.re >= 0 ? 0 : null;
  }
  if (op === 'Power' && Number.isInteger(args[1]) && args[1] > 0 && args[1] <= 4) {
    if (degrees[0] === 0 && includesPower(args[0])) return null;
    const power = degrees[0] * args[1];
    return power <= 4 ? power : null;
  }
  if (op === 'Power' && args[0] === 'i' && Number.isInteger(args[1])) return 0;
  if (op === 'Multiply' || op === 'InvisibleOperator') {
    const product = degrees.reduce((sum, value) => sum + value, 0);
    return product <= 4 ? product : null;
  }
  return null;
}

function zero(expression) {
  return engine.box(['Expand', expression.json]).evaluate().simplify().isSame(0);
}

function factors(node) {
  if (!Array.isArray(node)) return 1;
  const [op, ...args] = node;
  if (op === 'Delimiter' || op === 'Negate') return factors(args[0]);
  if (op === 'Power') return degree(args[0]) > 0 ? factors(args[0]) * args[1] : 0;
  if (op === 'Multiply' || op === 'InvisibleOperator') {
    return args.filter((value) => degree(value) > 0).reduce((sum, value) => sum + factors(value), 0);
  }
  if (op === 'Divide' || op === 'Rational') return degree(args[0]) > 0 ? factors(args[0]) : 0;
  return 1;
}

function linear(relation) {
  const [left, right] = relation.expression.ops;
  const nodes = relation.ast.slice(1);
  if (nodes.some((node) => degree(node) > 1)) return null;
  const difference = left.sub(right).simplify();
  const constant = difference.subs({ x: 0, y: 0 }).simplify();
  const x = difference.subs({ x: 1, y: 0 }).sub(constant).simplify();
  const y = difference.subs({ x: 0, y: 1 }).sub(constant).simplify();
  if (zero(x) && zero(y)) return null;
  const leading = zero(x) ? y : x;
  return {
    kind: relation.relation === 'Equal' ? 'equation' : /Equal$/.test(relation.relation) ? 'inclusive' : 'strict',
    leading,
    coefficients: [x, y, constant],
  };
}

function equivalent(left, right) {
  if (!left || !right || Boolean(left.relation) !== Boolean(right.relation)) return false;
  if (!left.relation) return zero(left.expression.sub(right.expression));
  const a = linear(left);
  const b = linear(right);
  if (!a || !b || a.kind !== b.kind || (a.kind !== 'equation' && a.leading.sgn !== b.leading.sgn)) return false;
  return a.coefficients.every((value, index) => zero(value.mul(b.leading).sub(b.coefficients[index].mul(a.leading))));
}

function answerKey(latex, form) {
  const key = parse(latex);
  if (!key || (key.relation && !linear(key)) || (form === 'factored' && (key.relation || factors(key.ast) < 2))) {
    throw bad('Use a supported answer key: a real or complex number, a polynomial in x or y, or a linear equation or inequality. Factored keys need at least two variable factors.');
  }
  return key;
}

function checkEquation(submission, key, form) {
  const expected = answerKey(key, form);
  const entered = parse(submission);
  if (!equivalent(entered, expected)) return { correct: false, supported: Boolean(entered && (!entered.relation || linear(entered))) };
  return { correct: form !== 'factored' || factors(entered.ast) >= factors(expected.ast), supported: true };
}

module.exports = { answerKey, checkEquation, equivalent };
