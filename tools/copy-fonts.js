// Copies the fonts into the app so it works offline. Runs after npm install.
const fs = require('node:fs');
const path = require('node:path');

const out = path.join(__dirname, '..', 'app', 'vendor');
fs.mkdirSync(out, { recursive: true });
for (const [pkg, name, weights] of [['grenze', 'grenze', [600, 700]], ['alegreya-sans', 'alegreya', [400, 500, 700]]]) {
  const dir = path.join(__dirname, '..', 'node_modules', '@fontsource', pkg);
  for (const w of weights) {
    const css = ['latin', 'latin-ext'].map(set => fs.readFileSync(path.join(dir, `${set}-${w}.css`), 'utf8')).join('\n');
    fs.writeFileSync(path.join(out, `${name}-${w}.css`), css.replaceAll('./files/', './'));
    for (const set of ['latin', 'latin-ext']) fs.copyFileSync(path.join(dir, 'files', `${pkg}-${set}-${w}-normal.woff2`), path.join(out, `${pkg}-${set}-${w}-normal.woff2`));
  }
  fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(out, `${pkg}-LICENSE.txt`));
}
