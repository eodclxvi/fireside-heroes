const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Store, checkRules } = require('../src/store');
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fireside-'));

test('saves and loads', () => {
  const s = new Store(path.join(temp(), 'data'));
  assert.equal(s.loadCharacters(), null);
  s.saveCharacters('{"list":[1]}');
  assert.equal(s.loadCharacters(), '{"list":[1]}');
  assert.throws(() => s.saveCharacters('{half'));
});

test('a damaged save falls back to the last good copy and is kept', () => {
  const s = new Store(temp());
  s.saveCharacters('{"list":[1]}'); s.loadCharacters();
  fs.writeFileSync(s.characters, '{"list":[');
  assert.equal(s.loadCharacters(), '{"list":[1]}');
  assert.ok(fs.readdirSync(s.dir).some(f => f.startsWith('characters.damaged-')));
});

test('rules files are checked before they replace anything', () => {
  const dir = temp(), s = new Store(path.join(dir, 'data')), good = path.join(dir, 'good.json'), bad = path.join(dir, 'bad.json');
  fs.writeFileSync(good, JSON.stringify(require('./sample'))); fs.writeFileSync(bad, '{"classes":[]}');
  assert.equal(s.loadRules(null), null);
  s.installRules(good);
  assert.throws(() => s.installRules(bad), /section/);
  assert.throws(() => checkRules('nope'), /not a rules file/);
  assert.equal(s.loadRules(null).classes.length, 3);
});
