import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const [template, style, questions, graph, app] = await Promise.all(
  ['index.html', 'styles.css', 'questions.js', 'graph.js', 'app.js'].map(read),
);
const embedded = template
  .replace('<link rel="stylesheet" href="./styles.css">', () => '<style>\n' + style + '</style>')
  .replace(/  <script defer src="\.\/(questions|graph|app)\.js"><\/script>\n/g, '')
  .replace('</body>', () => '  <script>\n' + [questions, graph, app].join('\n').replace(/<\/script/gi, '<\\/script') + '</script>\n</body>');

await mkdir(new URL('dist/', root), { recursive: true });
await Promise.all(['otis-matte.html', 'dist/index.html'].map(file =>
  writeFile(new URL(file, root), embedded),
));
console.log('Byggt otis-matte.html och dist/index.html');
