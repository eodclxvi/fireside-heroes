// Reading and writing files. Has no Electron code, so the tests can use it.
const fs = require('node:fs');
const path = require('node:path');
const { checkRules } = require('../app/check');

const read = file => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } };
const isJson = text => { try { JSON.parse(text); return true; } catch { return false; } };

// Write to a second file and rename it, so a crash can't leave half a save.
function writeSafe(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

class Store {
  constructor(dir) {
    this.dir = dir;
    this.characters = path.join(dir, 'characters.json');
    this.backup = path.join(dir, 'characters.backup.json');
    this.rules = path.join(dir, 'rules.json');
  }

  // Returns the save, or the last good copy if the save is damaged.
  loadCharacters() {
    const text = read(this.characters);
    if (text && isJson(text)) { writeSafe(this.backup, text); return text; }
    if (text) fs.renameSync(this.characters, path.join(this.dir, `characters.damaged-${Date.now()}.json`));
    const old = read(this.backup);
    return old && isJson(old) ? old : null;
  }

  saveCharacters(text) {
    if (typeof text !== 'string' || !isJson(text)) throw Error('Not a save');
    writeSafe(this.characters, text);
  }

  loadRules(bundled) {
    for (const file of [this.rules, bundled]) {
      const text = file && read(file);
      if (text) return checkRules(text);
    }
    return null;
  }

  installRules(file) {
    const text = fs.readFileSync(file, 'utf8');
    checkRules(text);
    if (fs.existsSync(this.characters)) fs.copyFileSync(this.characters, path.join(this.dir, `characters.before-rules-${Date.now()}.json`));
    writeSafe(this.rules, text);
  }
}

module.exports = { Store, checkRules };
