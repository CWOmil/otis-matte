// Exakt parabel som kvadratisk Bézierkurva. Kontrollpunkten ligger på
// tangenten vid den vänstra ändpunkten och mitt emellan ändpunkterna i x-led.
function graphGeometry({ a, h, k, marks, referenceY }) {
  const xValues = [0, h, ...marks.map(([x]) => x)];
  const half = Math.max(2, Math.ceil(Math.max(...xValues.map(x => Math.abs(x - h))) + 0.6));
  const minX = Math.floor(h - half);
  const maxX = Math.ceil(h + half);
  const f = x => a * (x - h) ** 2 + k;
  const edge = Math.abs(a) * Math.max(h - minX, maxX - h) ** 2;
  const visible = Math.max(4, Math.abs(k), ...marks.map(([, y]) => Math.abs(y)), edge * 0.67);
  const yValues = [0, k, referenceY ?? 0, ...marks.map(([, y]) => y)];
  const minY = Math.floor(Math.min(...yValues, k - (a < 0 ? visible : 0)) - 1);
  const maxY = Math.ceil(Math.max(...yValues, k + (a > 0 ? visible : 0)) + 1);
  const bounds = { left: 36, right: 324, top: 20, bottom: 209 };
  const px = x => bounds.left + (x - minX) * (bounds.right - bounds.left) / (maxX - minX);
  const py = y => bounds.bottom - (y - minY) * (bounds.bottom - bounds.top) / (maxY - minY);
  const midX = (minX + maxX) / 2;
  return {
    minX, maxX, minY, maxY, bounds, px, py,
    curve: [[minX, f(minX)], [midX, f(minX) + 2 * a * (minX - h) * (midX - minX)], [maxX, f(maxX)]],
  };
}

function tickStep(range, target) {
  const rough = range / target;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  return Math.max(1, [1, 2, 5, 10].find(step => step * magnitude >= rough) * magnitude);
}

function graphMarkup(spec, id) {
  const { minX, maxX, minY, maxY, bounds: { left, right, top, bottom }, px, py, curve } = graphGeometry(spec);
  const xStep = tickStep(maxX - minX, 10);
  const yStep = tickStep(maxY - minY, 8);
  const originX = px(0);
  const originY = py(0);
  const lines = [];
  for (let x = Math.ceil(minX / xStep) * xStep; x <= maxX; x += xStep) {
    if (x === 0) continue;
    lines.push(`<path class="grid-line" d="M ${px(x)} ${top} V ${bottom}"/><text x="${px(x)}" y="${bottom + 15}" text-anchor="middle">${number(x)}</text>`);
  }
  for (let y = Math.ceil(minY / yStep) * yStep; y <= maxY; y += yStep) {
    if (y === 0) continue;
    lines.push(`<path class="grid-line" d="M ${left} ${py(y)} H ${right}"/><text x="${left - 7}" y="${py(y) + 4}" text-anchor="end">${number(y)}</text>`);
  }
  const point = ([x, y]) => px(x) + ' ' + py(y);
  const hasReference = spec.referenceY !== undefined;
  const dashedLine = spec.axis ? 'x = ' + number(spec.h) : hasReference ? 'y = ' + number(spec.referenceY) : '';
  const coordinates = spec.marks.map(([x, y]) => '(' + number(x) + '; ' + number(y) + ')').join(' och ');
  const caption = dashedLine ? 'Streckad linje · ' + dashedLine : spec.hideCoordinates ? '' : 'Markerade punkter · ' + coordinates;
  const description = 'Parabeln öppnar ' + (spec.a > 0 ? 'uppåt' : 'nedåt') + '. Markerade punkter är ' +
    spec.marks.map(([x, y]) => 'x ' + number(x) + ', y ' + number(y)).join(' och ') + '.' +
    (dashedLine ? ' Streckad linje vid ' + dashedLine + '.' : '');
  return `<figure class="plot">
    <svg viewBox="0 0 360 236" role="img" aria-labelledby="${id}-title ${id}-desc">
      <title id="${id}-title">Parabel i koordinatsystem</title><desc id="${id}-desc">${description}</desc>
      <defs><clipPath id="${id}-clip"><rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}"/></clipPath></defs>
      ${lines.join('')}
      <path class="plot-axis" d="M ${left} ${originY} H ${right} m -5 -4 l 5 4 -5 4 M ${originX} ${bottom} V ${top} m -4 5 l 4 -5 4 5"/>
      <text x="${right + 10}" y="${originY + 4}">x</text><text x="${originX + 6}" y="${top - 5}">y</text>
      <text x="${left - 7}" y="${originY + 4}" text-anchor="end">0</text>
      <text x="${originX}" y="${bottom + 15}" text-anchor="middle">0</text>
      <g clip-path="url(#${id}-clip)">
        ${spec.axis ? `<path class="symmetry-axis" d="M ${px(spec.h)} ${top} V ${bottom}"/>` : ''}
        ${hasReference ? `<path class="reference-line" d="M ${left} ${py(spec.referenceY)} H ${right}"/>` : ''}
        <path class="parabola" d="M ${point(curve[0])} Q ${point(curve[1])} ${point(curve[2])}"/>
        ${spec.marks.map(([x, y]) => `<circle class="plot-dot" cx="${px(x)}" cy="${py(y)}" r="4.5"/>`).join('')}
      </g>
    </svg>
    ${caption ? `<figcaption>${caption}</figcaption>` : ''}
  </figure>`;
}

if (typeof module !== 'undefined') module.exports = { graphGeometry };
