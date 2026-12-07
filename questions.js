// Kanonisk uppgiftsbank. Behåll varje ID när du ändrar ett befintligt kort.
const questionGroups = [
  { topic: 'Nollproduktmetoden', make: product, rows: [
    ['n01', 1, -3, 1, 7], ['n02', 1, 2, 1, -6], ['n03', 1, -4, 2, 3],
    ['n04', 3, 2, 1, 5], ['n05', 1, 0, 4, -2], ['n06', 1, -2, 3, -2],
  ] },
  { topic: 'Konjugatregeln', make: conjugate, rows: [
    ['k01', 2, 6, 12], ['k02', 3, 4, 29], ['k03', 2, 3, 19],
    ['k04', 1, 5, -12], ['k05', 3, 2, 14], ['k06', 2, 4, -16],
  ] },
  { topic: 'Bråk och kvadrater', make: reciprocal, rows: [
    ['b01', 3, 1, 9], ['b02', -1, 1, 16], ['b03', 0, 9, 4],
    ['b04', 2, 1, 5], ['b05', -2, 4, 25],
  ] },
  { topic: 'Okänd parameter', make: parameter, rows: [
    ['p01', 3, 1, 2, 4], ['p02', -2, -1, 3, 9], ['p03', 4, 1, -2, 1],
    ['p04', 1, 2, 1, 4], ['p05', -3, -2, 2, 16],
  ] },
  { topic: 'Algebra och pq-formeln', make: pq, rows: [
    ['a01', 2, 5, -7, 3, 9], ['a02', 3, -3, -11, 6, 1], ['a03', 1, 1, -14, 5, -2],
    ['a04', 2, 4, -3, 0, 5], ['a05', 3, -5, 5, 1, 1], ['a06', 2, 10, 11, 2, 3],
    ['a07', 1, 4, 2, 2, 7], ['a08', 4, 0, -4, 0, 0],
  ] },
  { topic: 'Nollställen och symmetri', make: symmetry, rows: [
    ['s01', 2, 6, 1], ['s02', -5, -2, 1, 'roots'], ['s03', 7, 3, -1, 'axis'],
    ['s04', -6, -2, -1, 'turning'], ['s05', 1, -0.5, 1],
  ] },
  { topic: 'Andragradsolikheter', make: inequality, rows: [
    ['o01', 0, 5, '>'], ['o02', 0, 9, '≤', true], ['o03', 2, 4, '<'],
    ['o04', -1, 2, '≥'], ['o05', 3, 16, '>', true],
  ] },
  { topic: 'Nollställe från två punkter', make: midpoint, rows: [
    ['m01', -5, 8, 4], ['m02', -7, -1, -9, true], ['m03', 1, 7, 9, true],
    ['m04', -4, 1, -5], ['m05', -3, 7, 5],
  ] },
  { topic: 'Grafer och funktioner', make: functionFromGraph, rows: [
    ['g01', 1, 2, 3, 2], ['g02', -1, -1, 4, 0], ['g03', 1, -2, -1, 3],
    ['g04', -1, 2, -2], ['g05', 0.5, 0, -2],
  ] },
];

function number(value) {
  return String(value === 0 ? 0 : value).replace('-', '−').replace('.', ',');
}

function expression(...terms) {
  return terms.filter(([value]) => value !== 0).map(([value, variable = ''], index) => {
    const sign = index === 0 ? (value < 0 ? '−' : '') : (value < 0 ? ' − ' : ' + ');
    const magnitude = variable && Math.abs(value) === 1 ? '' : number(Math.abs(value));
    return sign + magnitude + variable;
  }).join('') || '0';
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function fraction(n, d) {
  const divisor = gcd(Math.abs(n), Math.abs(d));
  return [n / divisor * Math.sign(d), Math.abs(d) / divisor];
}

function ratio(n, d) {
  const [top, bottom] = fraction(n, d);
  return number(top) + (bottom === 1 ? '' : '/' + number(bottom));
}

function radical(n, d = 1) {
  // √(n/d) = √(n·d)/d. Dra sedan ut kvadratfaktorer och förkorta.
  if (n === 0) return '0';
  let inside = n * d;
  let outside = 1;
  for (let factor = 2; factor ** 2 <= inside; factor++) {
    while (inside % (factor ** 2) === 0) {
      inside /= factor ** 2;
      outside *= factor;
    }
  }
  const [top, bottom] = fraction(outside, d);
  if (inside === 1) return ratio(top, bottom);
  return (top === 1 ? '' : number(top)) + '√' + number(inside) + (bottom === 1 ? '' : '/' + number(bottom));
}

const linear = (a, b) => expression([a, 'x'], [b]);
const poly = (a, b, c) => expression([a, 'x²'], [b, 'x'], [c]);
const binomial = h => h === 0 ? 'x' : '(' + linear(1, -h) + ')';
const square = h => binomial(h) + '²';
const two = (variable, left, right) => variable + ' = ' + left + ' eller ' + variable + ' = ' + right;

function around(variable, n, d, radN, radD = 1) {
  if (!radN) return variable + ' = ' + ratio(n, d);
  const [top, bottom] = fraction(radN, radD);
  const from = Math.sqrt(top);
  const over = Math.sqrt(bottom);
  if (Number.isInteger(from) && Number.isInteger(over)) {
    return two(variable, ratio(n * over - d * from, d * over), ratio(n * over + d * from, d * over));
  }
  return variable + ' = ' + (n === 0 ? '' : ratio(n, d) + ' ') + '±' + radical(top, bottom);
}

function product(a, r, b, s) {
  const first = linear(a, -a * r);
  const second = linear(b, -b * s);
  const result = 'x = ' + number(r);
  return {
    prompt: 'Lös ekvationen. Svara exakt.', equation: '(' + first + ')(' + second + ') = 0',
    answer: r === s ? result + ' (dubbelrot)' : two('x', number(Math.min(r, s)), number(Math.max(r, s))),
    steps: [
      'En produkt blir noll när minst en av faktorerna är noll.',
      first + ' = 0 ger x = ' + number(r) + '. ' + second + ' = 0 ger x = ' + number(s) + '.',
      r === s ? 'Båda faktorerna ger samma lösning. Det kallas en dubbelrot.' : 'Båda lösningarna fungerar eftersom var och en gör en faktor till noll.',
    ],
  };
}

function conjugate(a, b, rhs) {
  const total = rhs + b ** 2;
  return {
    prompt: 'Lös ekvationen. Svara exakt.', equation: '(' + linear(a, b) + ')(' + linear(a, -b) + ') = ' + number(rhs),
    answer: total === 0 ? 'x = 0' : 'x = ±' + radical(total, a ** 2),
    steps: [
      'Med konjugatregeln försvinner termerna med x. Kvar blir ' + poly(a ** 2, 0, -(b ** 2)) + ' = ' + number(rhs) + '.',
      'Addera ' + number(b ** 2) + ' och dela sedan med ' + number(a ** 2) + '. Då får du x² = ' + ratio(total, a ** 2) + '.',
      total === 0 ? 'Bara 0 har kvadraten 0.' : 'Ta kvadratroten. Både +' + radical(total, a ** 2) + ' och −' + radical(total, a ** 2) + ' har rätt kvadrat.',
    ],
  };
}

function reciprocal(h, n, rhs) {
  return {
    prompt: 'Lös ekvationen. Svara exakt.', equation: number(n) + ' / ' + square(h) + ' = ' + number(rhs),
    answer: around('x', h, 1, n, rhs),
    steps: [
      'Nämnaren får aldrig vara noll. Därför är x = ' + number(h) + ' uteslutet.',
      'Multiplicera båda leden med ' + square(h) + ' och dela sedan med ' + number(rhs) + '. Då får du ' + square(h) + ' = ' + ratio(n, rhs) + '.',
      'Ta kvadratroten och ta med både plus och minus. Då är ' + linear(1, -h) + ' = ±' + radical(n, rhs) + '. Lös ut x. Inget av värdena gör nämnaren noll.',
    ],
  };
}

function parameter(slope, x, constant, rhs) {
  const center = slope * x + constant;
  const given = expression([slope, 'x'], [-1, 'a'], [constant]);
  return {
    prompt: 'För vilka värden på a gäller likheten?', equation: 'f(x) = ' + given + ' och (f(' + number(x) + '))² = ' + number(rhs),
    answer: around('a', center, 1, rhs),
    steps: [
      'Sätt in x = ' + number(x) + ' i funktionen. Då är f(' + number(x) + ') = ' + expression([center], [-1, 'a']) + '.',
      'Ta hänsyn till båda tecknen. För att kvadraten ska bli ' + number(rhs) + ' måste uttrycket vara +' + radical(rhs) + ' eller −' + radical(rhs) + '.',
      'Lös båda ekvationerna för a. Då ligger de två värdena ' + radical(rhs) + ' från ' + number(center) + ' på var sin sida.',
    ],
  };
}

function pq(a, b, c, d, e) {
  const p = b - d;
  const q = c - e;
  const delta = p ** 2 - 4 * a * q;
  return {
    prompt: 'Lös ekvationen med algebraisk metod. Svara exakt.', equation: poly(a, b, c) + ' = ' + linear(d, e),
    answer: delta < 0 ? 'Inga reella lösningar' : around('x', -p, 2 * a, delta, 4 * a ** 2) + (delta === 0 ? ' (dubbelrot)' : ''),
    steps: [
      'Subtrahera hela högerledet från båda leden. Då får du ' + poly(a, p, q) + ' = 0.',
      'Dela alla termer med ' + number(a) + '. I formen x² + px + q = 0 är då p = ' + ratio(p, a) + ' och q = ' + ratio(q, a) + '.',
      'I pq-formeln x = −p/2 ± √((p/2)² − q) blir mittpunkten −p/2 = ' + ratio(-p, 2 * a) + ' och talet under rottecknet ' + ratio(delta, 4 * a ** 2) + '.',
      delta < 0 ? 'Talet under rottecknet är negativt. En reell kvadrat kan aldrig vara negativ.' :
        delta === 0 ? 'Kvadratroten är 0. De två tecknen ger samma lösning.' :
          'Kvadratroten är ' + radical(delta, 4 * a ** 2) + '. Dra bort den från mittpunkten för det mindre värdet och lägg till den för det större.',
    ],
  };
}

function symmetry(root, h, direction, task) {
  const other = 2 * h - root;
  const a = direction;
  const k = -a * (root - h) ** 2;
  const left = Math.min(root, other);
  const right = Math.max(root, other);
  const rootMarks = [[left, 0], [right, 0]];
  const answerGraph = { a, h, k, axis: true, marks: rootMarks };
  if (task === 'roots') {
    const graph = { a, h, k, marks: rootMarks };
    return {
      prompt: 'Läs av funktionens båda nollställen i grafen.',
      graph: { ...graph, hideCoordinates: true },
      answerGraph: graph,
      answer: two('x', number(left), number(right)),
      steps: [
        'Ett nollställe är ett x-värde där y = 0. Sök där parabeln skär x-axeln.',
        'Läs av x-koordinaten vid varje skärning. Till vänster får du ' + number(left) + ' och till höger ' + number(right) + '.',
      ],
    };
  }
  if (task === 'axis') {
    return {
      prompt: 'Bestäm symmetrilinjens ekvation med hjälp av de två nollställena i grafen.',
      graph: { a, h, k, marks: rootMarks, hideCoordinates: true },
      answer: 'x = ' + number(h),
      steps: [
        'De markerade skärningarna med x-axeln ligger vid x = ' + number(left) + ' och x = ' + number(right) + '.',
        'Symmetrilinjen ligger mitt emellan nollställena. Ta medelvärdet av deras x-koordinater och skriv linjen som x = ' + number(h) + '.',
      ],
      answerGraph,
    };
  }
  if (task === 'turning') {
    const kind = a > 0 ? 'Minimipunkt' : 'Maximipunkt';
    return {
      prompt: 'Är den markerade vändpunkten en maximi- eller minimipunkt? Vid vilket x-värde ligger den?',
      graph: { a, h, k, marks: [[h, k]], hideCoordinates: true },
      answer: kind + ' vid x = ' + number(h),
      steps: [
        'Parabeln öppnar ' + (a > 0 ? 'uppåt, så vändpunkten ligger längst ner.' : 'nedåt, så vändpunkten ligger högst upp.'),
        'Följ rutnätet från den markerade punkten till x-skalan. Punktens x-koordinat är ' + number(h) + '.',
      ],
      answerGraph: { a, h, k, axis: true, marks: [[h, k]] },
    };
  }
  return {
    prompt: 'En andragradsfunktion har ett nollställe vid x = ' + number(root) + ' och sitt ' +
      (a > 0 ? 'minsta' : 'största') + ' värde vid x = ' + number(h) + '. Bestäm det andra nollstället.',
    answer: 'x = ' + number(other),
    steps: [
      'Parabelns symmetrilinje går genom vändpunkten och är x = ' + number(h) + '.',
      'Det kända nollstället ligger ' + number(Math.abs(root - h)) + ' steg ' + (root < h ? 'till vänster' : 'till höger') + ' om linjen.',
      'Gå lika långt åt andra hållet. Då får du x = ' + number(other) + '.',
    ],
    answerGraph,
  };
}

function inequality(h, rhs, op, useGraph) {
  const outer = op === '>' || op === '≥';
  const inclusive = op === '≥' || op === '≤';
  const distance = radical(rhs);
  const exact = Number.isInteger(Math.sqrt(rhs));
  const low = exact ? number(h - Math.sqrt(rhs)) : h === 0 ? '−' + distance : number(h) + ' − ' + distance;
  const high = exact ? number(h + Math.sqrt(rhs)) : h === 0 ? distance : number(h) + ' + ' + distance;
  const less = inclusive ? '≤' : '<';
  const greater = inclusive ? '≥' : '>';
  const answer = outer ? 'x ' + less + ' ' + low + ' eller x ' + greater + ' ' + high : low + ' ' + less + ' x ' + less + ' ' + high;
  const boundaryRule = inclusive ? 'Likhet är tillåten, så båda gränserna ingår.' : 'Olikheten är strikt, så gränserna ingår inte.';
  if (useGraph) {
    const graph = { a: 1, h, k: 0, referenceY: rhs, marks: [[h - Math.sqrt(rhs), rhs], [h + Math.sqrt(rhs), rhs]] };
    return {
      prompt: 'Använd grafen. För vilka x gäller f(x) ' + op + ' ' + number(rhs) + '?',
      graph,
      answerGraph: graph,
      answer,
      steps: [
        'Läs av var parabeln möter den streckade linjen y = ' + number(rhs) + '. Det sker vid x = ' + low + ' och x = ' + high + '.',
        outer ? 'Kurvan är ovanför linjen utanför de två gränserna.' : 'Kurvan är nedanför linjen mellan de två gränserna.',
        boundaryRule,
      ],
    };
  }
  return {
    prompt: 'Bestäm alla x som uppfyller olikheten. Svara exakt.', equation: square(h) + ' ' + op + ' ' + number(rhs),
    answer,
    steps: [
      'Tänk på ' + binomial(h) + ' som avståndet med tecken från ' + number(h) + '. Avståndet utan tecken är alltid positivt eller noll.',
      'Kvadraten är ' + number(rhs) + ' när avståndet är ' + distance + '. Gränserna är därför ' + low + ' och ' + high + '.',
      (outer ? 'Större avstånd ger värden utanför gränserna.' : 'Mindre avstånd ger värden mellan gränserna.') +
        ' ' + boundaryRule,
    ],
  };
}

function midpoint(x1, x2, y, useGraph) {
  const h = (x1 + x2) / 2;
  const a = y / (x1 - h) ** 2;
  const marks = [[x1, y], [x2, y]];
  return {
    prompt: useGraph
      ? 'Grafen har ett enda nollställe. Använd de två markerade punkterna för att bestämma nollstället och förklara varför.'
      : 'En parabel går genom punkterna (' + number(x1) + '; ' + number(y) + ') och (' + number(x2) + '; ' + number(y) + '). Funktionen har exakt ett nollställe. Vilket?',
    answer: 'x = ' + number(h),
    steps: [
      'Punkterna har samma y-värde. De ligger därför lika långt från symmetrilinjen.',
      'Ta medelvärdet av x-koordinaterna. (' + number(x1) + ' + (' + number(x2) + '))/2 = ' + number(h) + '.',
      'När parabeln bara har ett nollställe nuddar den x-axeln i vändpunkten. Nollstället ligger därför på symmetrilinjen.',
    ],
    graph: useGraph ? { a, h, k: 0, marks } : undefined,
    answerGraph: { a, h, k: 0, axis: true, marks: [...marks, [h, 0]] },
  };
}

function functionFromGraph(a, h, k, correct) {
  const formula = ([scale, vertex, height]) =>
    'f(x) = ' + poly(scale, -2 * scale * vertex, scale * vertex ** 2 + height);
  const expected = formula([a, h, k]);
  let options;
  if (correct !== undefined) {
    const variants = [[-a, h, k], [a, h + 2, k], [a, h, k - 3], [a * 2, h, k]];
    variants.splice(correct, 0, [a, h, k]);
    options = variants.map(formula);
  }
  const at = h === 0 ? 2 : 0;
  const y = a * (at - h) ** 2 + k;
  return {
    prompt: options ? 'Vilken funktion beskriver grafen?' : 'Bestäm f(x) från grafen. Svara på formen f(x) = ax² + bx + c.',
    options,
    answer: options ? 'Alternativ ' + 'ABCDE'[correct] + ' · ' + expected : expected,
    steps: [
      'Parabeln öppnar ' + (a > 0 ? 'uppåt' : 'nedåt') + '. Koefficienten framför x² måste vara ' + (a > 0 ? 'positiv' : 'negativ') + '.',
      'Vändpunkten är (' + number(h) + '; ' + number(k) + '). Skriv då funktionen som f(x) = a · ' + square(h) +
        (k < 0 ? ' − ' + number(-k) : ' + ' + number(k)) + '.',
      'Läs av den andra markerade punkten (' + number(at) + '; ' + number(y) + '). Sätt in koordinaterna. Då får du a · ' +
        number((at - h) ** 2) + ' = ' + number(y - k) + ' och a = ' + number(a) + '.',
      'Multiplicera ut kvadraten och förenkla. Då får du ' + expected + '.',
    ],
    graph: { a, h, k, marks: [[h, k], [at, y]] },
  };
}

const questions = questionGroups.flatMap(({ topic, make, rows }) =>
  rows.map(([id, ...values]) => ({ id, topic, ...make(...values) })));

if (typeof module !== 'undefined') module.exports = { questions, questionGroups };
