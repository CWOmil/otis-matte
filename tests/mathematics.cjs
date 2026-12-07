const assert = require('node:assert/strict');
const {questions, questionGroups} = require('../questions.js');
const { graphGeometry } = require('../graph.js');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, [a, b].join(' != '));
const normal = str => str.replaceAll('−', '-').replaceAll(',', '.').replaceAll(' ', '');
const count = records => new Set(records).size;
const finite = value => assert.ok(Number.isFinite(value), String(value));
function numeric(printed) {
  const terms = normal(printed).match(/[+-]?[^+-]+/g);
  assert.ok(terms, printed);
  return terms.reduce((total, term) => total + numericTerm(term), 0);
}
function numericTerm(term) {
  const [numerator, denominator = '1'] = term.split('/');
  const match = numerator.match(/^([+-]?)([0-9.]*)(?:√([0-9.]+))?$/u);
  assert.ok(match, term);
  const [, sign, coefficient, radicand] = match;
  const x = (sign === '-' ? -1 : 1) * Number(coefficient || '1') *
    (radicand ? Math.sqrt(Number(radicand)) : 1) / Number(denominator);
  finite(x);
  return x;
}
function roots(answer) {
  if (answer === 'Inga reella lösningar') return [];
  let str = answer.replace(/ \(dubbelrot\)/g, '').replace(/[ax] = /g, '');
  if (!str.includes('±')) return str.split(' eller ').map(numeric);
  const [center, distance] = str.split('±').map(part => part.trim());
  const h = center ? numeric(center) : 0;
  const r = numeric(distance);
  return [h - r, h + r];
}
function polynomial(printed, x) {
  const expression = normal(printed).replace(/^f\(x\)=/, '');
  const monomials = expression.match(/[+-]?[^+-]+/g);
  return monomials.reduce((sum, term) => {
    const [, coefficient, variable = ''] = term.match(/^([+-]?[0-9.]*)(x²?)?$/);
    const c = coefficient === '-' ? -1 : !coefficient || coefficient === '+' ? 1 : Number(coefficient);
    return sum + c * x ** variable.length;
  }, 0);
}
function graphAt(g, x) { return g.a * (x - g.h) ** 2 + g.k; }
function checkRoots(answer, expectedCount, evaluate) {
  const values = roots(answer);
  assert.equal(values.length, expectedCount);
  assert.equal(count(values), expectedCount);
  for (const x of values) near(evaluate(x), 0);
}
const checks = {
  n([a, r, b, s], q) { checkRoots(q.answer, r === s ? 1 : 2, x => a * (x - r) * b * (x - s)); },
  k([a, b, rhs], q) { checkRoots(q.answer, Math.sign(rhs + b * b) + 1, x => (a * x + b) * (a * x - b) - rhs); },
  b([h, n, rhs], q) { checkRoots(q.answer, 2, x => n / (x - h) ** 2 - rhs); },
  p([s, x, c, rhs], q) { checkRoots(q.answer, 2, a => (s * x + c - a) ** 2 - rhs); },
  a([a, b, c, d, e], q) {
    const delta = (b-d)**2 - 4*a*(c-e);
    checkRoots(q.answer, Math.sign(delta) + 1, x => polynomial(q.equation.split(' = ')[0], x) - polynomial(q.equation.split(' = ')[1], x));
  },
  s([r, h, direction], q) {
    const [other] = roots(q.answer);
    near(r - h, h - other);
    for (const x of [r, other]) near(graphAt(q.answerGraph, x), 0);
    assert.equal(Math.sign(q.answerGraph.a), direction);
  },
  o([h, rhs, op], q) {
    const bounds = q.answer.split(/x [<≤] | eller x [>≥] | [<≤] x [<≤] /g).filter(Boolean).map(numeric);
    near(bounds[0], h - Math.sqrt(rhs));
    near(bounds[1], h + Math.sqrt(rhs));
    assert.equal(q.answer.includes(' eller '), ['>', '≥'].includes(op));
    assert.equal(/[≤≥]/.test(q.answer), ['≤', '≥'].includes(op));
  },
  m([x1, x2, y], q) {
    const [root] = roots(q.answer);
    near(root, x1 + (x2-x1)/2);
    near(graphAt(q.answerGraph, root), 0);
    near(graphAt(q.answerGraph, x1), y);
    near(graphAt(q.answerGraph, x2), y);
  },
  g([a, h, k, correct], q) {
    assert.equal(q.answer, 'Alternativ ' + 'ABCDE'[correct] + ' · ' + q.options[correct]);
    const samples = [-3, 0, 3];
    assert.equal(count(q.options), 5);
    const matches = q.options.filter(option => samples.every(x => Math.abs(polynomial(option, x) - graphAt(q.graph, x)) < 1e-8));
    assert.deepEqual(matches, [q.options[correct]]);
  },
};
assert.equal(questions.length, 50);
assert.deepEqual(questionGroups.map(group => group.rows.length), [6, 6, 5, 5, 8, 5, 5, 5, 5]);
assert.equal(count(questions.map(q => q.id)), 50);
assert.equal(count(questions.map(q => JSON.stringify([q.prompt, q.equation, q.options]))), 50);
for (const {rows} of questionGroups) {
  for (const [id, ...row] of rows) {
    const q = questions.find(q => q.id === id);
    checks[id[0]](row, q);
    for (const graph of [q.graph, q.answerGraph].filter(Boolean)) {
      for (const [x, y] of graph.marks) near(graphAt(graph, x), y);
      const { px, py, curve, bounds } = graphGeometry(graph);
      for (const [x, y] of graph.marks) {
        assert.ok(px(x) > bounds.left && px(x) < bounds.right);
        assert.ok(py(y) > bounds.top && py(y) < bounds.bottom);
      }
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const bezier = axis => (1 - t) ** 2 * curve[0][axis] +
          2 * t * (1 - t) * curve[1][axis] + t ** 2 * curve[2][axis];
        near(bezier(1), graphAt(graph, bezier(0)));
      }
    }
  }
}
console.log('Separately verified all 50 printed answers across nine types, all 15 graph models, marker coordinates, and unique option per graph.');
