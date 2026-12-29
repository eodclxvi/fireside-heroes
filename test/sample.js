// A tiny made-up rules file, so the tests run without the real rules text.
const f = (n, t = 'Sample text.') => ({ n, t });
const sub = (n, sc) => ({ n, b: 'Sample.', sc, f: [[f(n + ' one')], [f(n + ' two')], [f(n + ' three')]] });
const cls = (n, dom, sc) => ({ n, b: 'Sample.', dom, ev: 10, hp: 6, items: 'A spoon or a hat', hope: f(n + ' hope'), f: [f(n + ' feature')], subs: [sub(n + ' Red', sc), sub(n + ' Blue', null)], bq: ['Why?', 'Who?', 'Where?'], cq: ['How?', 'When?', 'What?'] });
const doms = ['Tea', 'Toast', 'Jam'];
module.exports = {
  classes: [cls('Baker', ['Tea', 'Toast'], 'instinct'), cls('Brewer', ['Toast', 'Jam'], 'knowledge'), cls('Gardener', ['Jam', 'Tea'], 'strength')],
  ancestries: [{ n: 'Teapot', b: 'Sample.', f: [f('Spout'), f('Handle')] }, { n: 'Giantish', b: 'Sample.', f: [f('Endurance'), f('Nimble')] }],
  communities: [{ n: 'Kitchen', b: 'Sample.', f: [f('Warm')] }],
  cards: doms.flatMap(d => Array.from({ length: 10 }, (_, i) => [1, 2].map(k => ({ n: `${d} ${i + 1}-${k}`, l: i + 1, d, k: 'Spell', r: 1, t: 'Sample text.' }))).flat()),
  weapons: [
    { n: 'Rolling Pin', tr: 'strength', r: 'Melee', d: 'd8+1', ty: 'phy', h: 2, t: 'Heavy: \u22121 to Evasion', c: 'primary', ti: 1 },
    { n: 'Whisk', tr: 'finesse', r: 'Melee', d: 'd6', ty: 'phy', h: 1, t: '', c: 'primary', ti: 1 },
    { n: 'Pot Lid', tr: 'strength', r: 'Melee', d: 'd4', ty: 'phy', h: 1, t: 'Protective: +1 to Armor Score', c: 'secondary', ti: 1 },
  ],
  armor: [{ n: 'Apron', b: [5, 11], s: 3, t: '', ti: 1 }],
  stances: [], beasts: [], ideas: ['Early Riser'],
};
