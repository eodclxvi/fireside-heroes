// Checks a rules file before the app uses it. Shared by the desktop app, the phone app and the tests.
(root => {
const SHAPE = {
  classes: ['n', 'b', 'dom', 'ev', 'hp', 'items', 'hope', 'f', 'subs', 'bq', 'cq'],
  ancestries: ['n', 'b', 'f'], communities: ['n', 'b', 'f'], cards: ['n', 'l', 'd', 'k', 'r', 't'],
  weapons: ['n', 'tr', 'r', 'd', 'ty', 'h', 't', 'c', 'ti'], armor: ['n', 'b', 's', 't', 'ti'],
  stances: ['n', 't', 'ti'], beasts: ['n', 'ti', 'h', 'f'],
};

function checkRules(text) {
  let r;
  try { r = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw Error('That file is not a rules file. It should be a .json file made by the build_rules tool.'); }
  for (const [part, keys] of Object.entries(SHAPE)) {
    if (!Array.isArray(r?.[part])) throw Error(`That file is not a complete rules file. It has no “${part}” section.`);
    for (const x of r[part]) for (const k of keys) if (x?.[k] === undefined) throw Error(`The rules file has an incomplete entry in “${part}”${typeof x?.n === 'string' ? `: ${x.n}` : ''}.`);
  }
  for (const part of ['classes', 'ancestries', 'communities', 'cards', 'weapons', 'armor']) if (!r[part].length) throw Error(`The “${part}” section of that rules file is empty.`);
  return r;
}

if (typeof module === 'object') module.exports = { checkRules };
else root.checkRules = checkRules;
})(globalThis);
