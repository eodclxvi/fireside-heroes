// Everything the app needs from the device it runs on: saving, choosing files and exporting.
// The desktop app gets these from src/preload.js. Phones and browsers use the versions below.
(() => {
if (window.bridge) {
  window.host = { ...window.bridge, device: 'computer', accept: '.json,.txt,application/json', exportLabel: 'Save file', exported: 'Saved.' };
  return;
}

const native = window.Capacitor?.isNativePlatform?.() ? window.Capacitor : null;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;

// A small key and value store in IndexedDB.
let opening;
const db = () => opening ??= new Promise((ok, no) => {
  const r = indexedDB.open('fireside-heroes', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const run = async (mode, work) => {
  const t = (await db()).transaction('files', mode), q = work(t.objectStore('files'));
  return new Promise((ok, no) => { t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); });
};
const get = key => run('readonly', s => s.get(key));
const put = (key, value) => run('readwrite', s => s.put(value, key));

const pick = () => new Promise(ok => {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = host.accept; i.hidden = true;
  i.onchange = () => { ok(i.files[0] || null); i.remove(); };
  i.oncancel = () => { ok(null); i.remove(); };
  document.body.append(i);
  i.click();
});

async function exportFile(name, text) {
  if (native) { // write a temporary file, then open the share sheet
    const { uri } = await native.nativePromise('Filesystem', 'writeFile', { path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
    try { await native.nativePromise('Share', 'share', { title: name, files: [uri] }); } catch (e) { if (/cancel/i.test(e?.message)) return false; throw e; }
    return true;
  }
  if (navigator.canShare && navigator.maxTouchPoints) {
    for (const [n, type] of [[name, 'application/json'], [name.replace(/\.json$/, '.txt'), 'text/plain']]) {
      const files = [new File([text], n, { type })];
      if (!navigator.canShare({ files })) continue;
      try { await navigator.share({ files }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}

window.host = {
  device: 'device',
  // Android's file picker can grey out .json files, so let it show everything.
  accept: /Android/.test(navigator.userAgent) ? '' : '.json,.txt,application/json',
  exportLabel: native || navigator.maxTouchPoints ? 'Share file' : 'Save file',
  exported: 'Done.',
  tip: ios && !installed && !native ? 'On iPhone or iPad, add the app to your Home Screen first: tap Share, then Add to Home Screen, and open it from there. The installed app keeps its own characters, separate from Safari.' : '',
  async start() {
    const out = { version: document.querySelector('meta[name="version"]')?.content || 'dev', saved: null, rules: null, error: '' };
    try {
      navigator.storage?.persist?.();
      out.saved = await get('characters') ?? null;
      const rules = await get('rules');
      if (rules) out.rules = checkRules(rules);
    } catch (e) { out.error = e?.message || 'This browser would not open its storage.'; }
    return out;
  },
  save: text => put('characters', text).then(() => true, () => false),
  exportFile,
  async chooseRules() {
    const file = await pick();
    if (!file) return null;
    try {
      const text = await file.text();
      checkRules(text);
      const old = await get('characters');
      if (old) await put('characters-before-rules', old);
      await put('rules', text);
    } catch (e) { return { error: e.message }; }
    location.reload();
    return {};
  },
};

if (!native && 'serviceWorker' in navigator && location.protocol.startsWith('http') && document.querySelector('meta[name="version"]')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
