/* ==== SETTINGS: six small pages, no scrolling. Every change is saved at once ==== */
'use strict';
const Settings = {
  tab: 'piano', from: 'title',
  open(tab) {
    if (UI.screen !== 'settings' && UI.screen !== 'setup' && UI.screen !== 'check') this.from = UI.screen;
    if (tab) this.tab = tab;
    UI.closeOverlay();
    UI.show(`<div class="screen pq settings night"><div class="topbar"><button class="btn small gold" id="seOk">Done</button><h2 class="bar-title">Settings</h2>${UI.micChip()}</div>
      <div class="tabs" role="tablist">${[['piano', 'Piano'], ['read', 'Reading'], ['game', 'Game'], ['sound', 'Sound'], ['bard', 'Bard'], ['about', 'About']].map(t => `<button role="tab" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div>
      <div class="win panel" id="sePage"></div></div>`, 'settings');
    $('#seOk').onclick = () => { Snd.fx('tap'); if (this.from === 'map' && typeof MapScreen !== 'undefined') MapScreen.open(); else Title.open(); };
    $$('[data-tab]').forEach(b => b.onclick = () => { Snd.fx('tap'); this.tab = b.dataset.tab; this.page(); });
    this.page();
  },
  /* a row of choices; the chosen one is gold */
  seg(key, options) { return `<div class="seg" data-key="${key}">${options.map(o => `<button class="btn small${o[0] === this.val(key) ? ' gold' : ''}" data-v="${o[0]}" aria-pressed="${o[0] === this.val(key)}">${o[1]}</button>`).join('')}</div>`; },
  val(key) {
    const d = Store.d;
    if (key === 'names') return d.names === true ? 'on' : d.names === false ? 'off' : 'auto';
    if (key === 'read') return String(d.read || 1);
    if (key === 'stats') return Stats.on() ? 'on' : 'off';
    if (key === 'phones' || key === 'lookAhead' || key === 'calm') return d[key] ? 'on' : 'off';
    return String(d[key]);
  },
  set(key, v) {
    const d = Store.d;
    if (key === 'stats') { Stats.setOn(v === 'on'); return; }
    if (key === 'names') d.names = v === 'auto' ? 'auto' : v === 'on';
    else if (key === 'read' || key === 'tempo') d[key] = +v;
    else if (key === 'phones' || key === 'lookAhead' || key === 'calm') d[key] = v === 'on';
    else d[key] = v;
    Store.save();
  },
  page() {
    const d = Store.d, page = $('#sePage'); if (!page) return;
    $$('[data-tab]').forEach(b => { const on = b.dataset.tab === this.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const g = (title, body, about) => `<div class="group"><h3>${title}</h3>${body}${about ? `<p class="muted about">${about}</p>` : ''}</div>`;
    const input = { mic: 'Real piano, with the microphone', midi: 'Digital piano', keys: 'Keys on the screen' }[d.input] || 'Not chosen yet';
    const pages = {
      piano: () => g('How you play', `<div class="row"><span>${input}</span><button class="btn small gold" id="seSetup">Set up</button></div>${Setup.btButton()}`)
        + g('Keys on the screen', this.seg('keys', [['auto', 'When needed'], ['always', 'Always'], ['never', 'Never']]))
        + g('Timing delay', `<div class="row"><input type="range" id="seLat" min="0" max="300" step="5" value="${d.lat}" aria-label="Timing delay"><span class="num" id="seLatTxt">${d.lat} ms</span></div>`, 'Set up measures this for you.'),
      read: () => g('Reading level', this.seg('read', [1, 2, 3, 4, 5, 6].map(i => [String(i), String(i)])), `<b>${levelName(d.read || 1)}.</b> ${LEVEL_INFO[d.read || 1][1]}`)
        + g('Not sure?', '<div class="row"><button class="btn small" id="seCheck">Find my level</button></div>', 'A few short lines, about two minutes.')
        + g('Note names', this.seg('names', [['auto', 'Auto'], ['on', 'Always'], ['off', 'Never']]), 'Auto: each name fades away once you know the note.')
        + g('Look-ahead training', this.seg('lookAhead', [['off', 'Off'], ['on', 'On']]), 'Bars you have read fade out, so your eyes move on.'),
      game: () => g('Challenge', this.seg('challenge', Object.keys(CHALLENGE).map(k => [k, CHALLENGE[k].name])), CHALLENGE[d.challenge].about)
        + g('Speed of the music', this.seg('tempo', [['0.8', 'Slower'], ['1', 'Normal'], ['1.15', 'Faster']]))
        + g('Calm effects', this.seg('calm', [['off', 'Off'], ['on', 'On']]), 'On: no shaking and no flashes.'),
      sound: () => g('Music', Volume.slider('musicVol'), 'At 0 the music is silent.')
        + g('Sounds', Volume.slider('sfxVol'), 'The beat clicks of a fight stay on, so you can keep time.')
        + g('Headphones', this.seg('phones', [['off', 'No'], ['on', 'Yes']]), 'With headphones the band can play while you do.'),
      bard: () => g('Name', `<div class="row"><input type="text" id="seName" maxlength="14" value="${esc(d.name)}" aria-label="Bard name"></div>`)
        + g('Start again', `<button class="btn danger small" id="seReset">Reset progress</button>`, 'Back to level 1 and the first land.')
        + (Profiles.list().length > 1 ? g('Remove', '<button class="btn danger small" id="seDel">Remove this bard</button>') : ''),
      about: () => g('Your privacy', '<p>The microphone sound never leaves this device. Anonymous totals, like how often each level is lost, help fix hard spots. Never your name.</p>' + this.seg('stats', [['on', 'Send totals'], ['off', 'Off']]))
        + `<div class="seg links"><a class="btn small" href="privacy.html${location.search}">Privacy</a><a class="btn small" href="credits.html${location.search}">Credits</a></div>`
        + (Share.can() ? g('Share Piano Quest', '<button class="btn small gold" id="seShare">Tell a teacher or a friend</button>') : '')
        + (HomeScreen.offer() ? g('Home Screen', '<button class="btn small" id="seHome">Show me how</button>', 'Keeps your progress safe, and opens like an app.') : '')
        + g('Help', '<p>No sound on iPhone? Turn off silent mode. Stuck somewhere, or something not working?</p><button class="btn small" id="seReport">Report a problem</button>')
        + `<p class="muted">Piano Quest, version ${CONFIG.version}</p>`
    };
    page.innerHTML = pages[this.tab]();
    page.dataset.tab = this.tab;
    $$('[data-key]', page).forEach(s => $$('button', s).forEach(b => b.onclick = () => { Snd.fx('tap'); this.set(s.dataset.key, b.dataset.v); this.page(); }));
    Setup.bindBt(page); Volume.bind(page);
    const on = (id, ev, fn) => { const el = $(id, page); if (el) el[ev] = fn; };
    on('#seSetup', 'onclick', () => { Snd.fx('tap'); Setup.open({ next: () => Settings.open() }); });
    on('#seCheck', 'onclick', () => { Snd.fx('tap'); Check.open({ next: () => Settings.open() }); });
    on('#seLat', 'oninput', e => { d.lat = +e.target.value; $('#seLatTxt').textContent = d.lat + ' ms'; Store.save(); });
    on('#seName', 'oninput', e => { d.name = e.target.value.trim().slice(0, 14) || (Profiles.get(Store.who) || { name: 'Bard' }).name; Store.save(); });
    on('#seShare', 'onclick', () => { Snd.fx('tap'); Share.invite(); });
    on('#seHome', 'onclick', () => { Snd.fx('tap'); HomeScreen.open(); });
    on('#seReport', 'onclick', () => { Snd.fx('tap'); ProblemReport.open('settings', () => Settings.open('about')); });
    on('#seReset', 'onclick', () => Ask.hold('Start again?', `All of ${esc(d.name)}'s stars, friends and levels will be gone. This cannot be undone.`, 'Reset', () => { Store.resetProgress(); Title.open(); }));
    on('#seDel', 'onclick', () => Ask.hold('Remove this bard?', `${esc(d.name)} and all their progress will be gone. This cannot be undone.`, 'Remove', () => { Profiles.remove(Store.who); Store.load(null); Select.open(); }));
  }
};
