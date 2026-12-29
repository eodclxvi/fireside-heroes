const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'app', 'rules.js'), 'utf8');
const load = data => { global.window = global; global.SRD = data; vm.runInThisContext(code); return global.R; };
const real = process.env.RULES || path.join(__dirname, '..', 'app', 'rules.json');
const sets = [['sample rules', require('./sample')]];
if (fs.existsSync(real)) sets.push(['full rules', JSON.parse(fs.readFileSync(real, 'utf8'))]);

for (const [name, data] of sets) {
  test(`${name}: every subclass can level from 1 to 10 and back`, () => {
    const R = load(data);
    for (const c of data.classes) for (const s of c.subs) for (let seed = 1; seed <= 12; seed++) {
      let ch = Object.assign(R.fresh(), { name: 'T', cls: c.n, sub: s.n, anc: data.ancestries[0].n, com: data.communities[0].n, traits: R.defTraits(s.sc) });
      if (s.n === 'Beastbound') ch.companion = R.blankComp();
      let r = seed * 7919;
      const rnd = k => (r = (r * 1103515245 + 12345) & 0x7fffffff) % k;
      while (ch.level < 10) {
        let L, tries = 0;
        do { L = randomLevel(R, data, ch, rnd); } while (R.levelErrors(ch, L).length && ++tries < 500);
        assert.ok(tries < 500, `${s.n} at level ${ch.level}: ${R.levelErrors(ch, L)}`);
        const before = ch;
        ch = R.levelUp(ch, L);
        assert.equal(ch.level, before.level + 1);
        assert.deepEqual(R.undoLevel(ch).add, before.add);
      }
      assert.deepEqual(R.clean(JSON.parse(JSON.stringify(ch))), ch, 'export and import keep everything');
      const d = R.calc(ch);
      assert.ok(d.prof >= 4 && d.prof <= 6 && d.hp <= 12 && d.stress <= 12);
    }
  });
}

test('gear changes the numbers', () => {
  const R = load(sets[0][1]);
  const ch = Object.assign(R.fresh(), { cls: 'Baker', sub: 'Baker Red', anc: 'Giantish', com: 'Kitchen' });
  ch.gear = { primary: 'Whisk', secondary: 'Pot Lid', stowed: ['', ''], armor: 'Apron' };
  let d = R.calc(ch);
  assert.deepEqual([d.ev, d.armor, d.maj, d.sev, d.hp], [11, 4, 6, 12, 7]);
  assert.equal(R.hands(ch), 2);
  ch.gear.primary = 'Rolling Pin';
  assert.equal(R.calc(ch).ev, 10);
  assert.match(R.warnings(ch).join(), /need 3 hands/);
});

test('bad imports are refused or cleaned', () => {
  const R = load(sets[0][1]);
  for (const x of [null, [], {}, { v: 2 }, { v: 1, cls: '__proto__' }, { v: 1, cls: 'Nobody' }]) assert.throws(() => R.clean(x));
  const c = R.clean({ v: 1, cls: 'Baker', level: 99, anc: 'constructor', name: { a: 1 }, items: ['ok', 5] });
  assert.deepEqual([c.level, c.anc, c.name, c.items], [10, '', '', ['ok']]);
});

function randomLevel(R, data, ch, rnd) {
  const L = { adv: [], traits: [], exps: [], exp: 'New', cexp: 'New', multi: null }, next = { ...ch, level: ch.level + 1 };
  for (let left = 2; left;) {
    const o = [];
    for (const k in R.ADV) for (let t = 2; t <= R.tier(next.level); t++) if (R.ADV[k].c <= left && R.slots(next, k, t) > L.adv.filter(x => x.k === k && x.t === t).length) o.push({ k, t });
    if (!o.length) break;
    const pick = o[rnd(o.length)];
    L.adv.push(pick); left -= R.ADV[pick.k].c;
  }
  const marked = [5, 8].includes(next.level) ? [] : ch.traitMarks, free = R.TR.filter(t => !marked.includes(t));
  for (const a of L.adv) {
    if (a.k === 'traits') L.traits.push(...free.splice(0, 2));
    if (a.k === 'exp') L.exps.push(0, 1);
    if (a.k === 'multi') { const o = data.classes.filter(c => c.n !== ch.cls), c = o[rnd(o.length)]; L.multi = { cls: c.n, dom: c.dom[rnd(2)], sub: c.subs[rnd(2)].n }; }
  }
  return L;
}
