// Makes www/, the version of the app for phones and browsers.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..'), src = path.join(root, 'app'), out = path.join(root, 'www');
const { version } = require('../package.json');

fs.rmSync(out, { recursive: true, force: true });
// The rules text must never end up on a public page.
fs.cpSync(src, out, { recursive: true, filter: f => !/rules.*\.json$/i.test(path.basename(f)) });

const page = path.join(out, 'index.html');
fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('<title>', `<meta name="version" content="${version}">\n<title>`));

const files = fs.readdirSync(out, { recursive: true }).filter(f => fs.statSync(path.join(out, f)).isFile()).map(f => f.replaceAll('\\', '/')).sort();
const hash = crypto.createHash('sha256');
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(out, f)));
const sw = fs.readFileSync(path.join(root, 'mobile', 'sw.js'), 'utf8')
  .replace('__CACHE__', `fireside-${version}-${hash.digest('hex').slice(0, 10)}`)
  .replace('__FILES__', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')]));
fs.writeFileSync(path.join(out, 'sw.js'), sw);
console.log(`Built www/ with ${files.length + 1} files, version ${version}`);
