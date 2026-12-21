// Inlines the engine, data and UI into one self-contained HTML file: PREVIEW/dist/index.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const read = p => readFileSync(new URL(p, here), 'utf8');
const js = ['src/engine.js', 'src/data.js', 'src/app.js'].map(p => '<script>\n' + read(p).replace(/<\/script/gi, '<\\/script') + '\n</script>').join('\n');
const html = read('src/index.html').replace('<!--SCRIPTS-->', () => js);
mkdirSync(new URL('dist/', here), { recursive: true });
writeFileSync(new URL('dist/index.html', here), html);
console.log('Built PREVIEW/dist/index.html (' + Math.round(html.length / 1024) + ' KB)');

// Private edition: same app plus PRIVATE/personal.js. Written outside PREVIEW so it never lands in the export bundle.
if (process.argv.includes('--personal')) {
  const personal = '<script>\n' + readFileSync(new URL('../PRIVATE/personal.js', here), 'utf8') + '\n</script>';
  // engine + data, then personal seed, then app
  const parts = ['src/engine.js', 'src/data.js'].map(p => '<script>\n' + read(p) + '\n</script>').join('\n') + '\n' + personal + '\n<script>\n' + read('src/app.js') + '\n</script>';
  const page = read('src/index.html').replace('<title>Card Perks preview</title>', '<title>Card Perks · personal</title>').replace('<!--SCRIPTS-->', () => parts);
  writeFileSync(new URL('../PRIVATE/card-perks-personal.html', here), page);
  console.log('Built PRIVATE/card-perks-personal.html');
}
