// Gets the rules and saved characters, then starts the app.
// Without a rules file it shows the setup screen instead.
const script = src => new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = () => no(Error('Could not load ' + src));
  document.body.append(s);
});

const setup = message => {
  document.querySelector('#credits').hidden = true;
  const app = document.querySelector('#app');
  app.innerHTML = `<section class="setup"><div>${ART.fire}<h1>Fireside Heroes</h1>
    <p>To start, load a rules file. It holds the classes, cards and gear that the app uses.</p>
    <p>Someone in your group may have one to share with you. To make your own, follow the steps in the project’s README.</p>
    ${host.tip ? `<p class="tip">${host.tip}</p>` : ''}
    <p id="msg" role="alert"></p>
    <div class="acts"><button type="button" class="main" id="pick">Choose rules file</button></div></div></section>`;
  const msg = document.querySelector('#msg');
  msg.textContent = message || '';
  document.querySelector('#pick').onclick = async () => {
    const r = await host.chooseRules();
    if (r?.error) msg.textContent = r.error;
  };
};

(async () => {
  const start = await host.start();
  Object.assign(host, { saved: start.saved, version: start.version });
  await script('art.js');
  if (!start.rules) return setup(start.error);
  window.SRD = start.rules;
  await script('rules.js');
  await script('app.js');
})().catch(e => { document.querySelector('#app').textContent = 'Fireside Heroes could not start: ' + e.message; });
