/* ==== STATS: anonymous daily totals and "Report a problem", so hard spots and bugs can be fixed ====
   What is sent: counts such as "meadow3 lost 1 time", the game version, web or app, the way of playing,
   and short error messages. Never a bard's name, an id, or anything about the device that could tell who plays.
   The server only adds the counts to the day's totals. Players can switch it off in Settings > About. */
'use strict';
const Stats = {
  URL: 'https://vixnqsnafiwlhqwtohoc.supabase.co/functions/v1/piano-quest',
  KEY: 'pianoQuest.stats',   // 'off' when the player switched it off (one switch for the whole device)
  counts: {}, errors: {}, n: 0,
  on() { try { return localStorage.getItem(this.KEY) !== 'off'; } catch (e) { return true; } },
  setOn(v) { try { if (v) localStorage.removeItem(this.KEY); else localStorage.setItem(this.KEY, 'off'); } catch (e) {} if (!v) { this.counts = {}; this.errors = {}; } },
  /* the developer's own copies and test runs send nothing */
  quiet() { return /^(localhost|127\.|0\.0\.0\.0|$)/.test(location.hostname) && !CONFIG.native || /[?&]dev\b/.test(location.search) || navigator.webdriver; },
  app() { return CONFIG.native ? 'ios' : 'web'; },
  input() { const i = typeof Store !== 'undefined' && Store.d && Store.d.input; return ['mic', 'midi', 'keys'].includes(i) ? i : ''; },
  place(id) { return String(id || '').toLowerCase().replace(/^arcade\d+$/, 'arcade').replace(/[^a-z0-9_.-]/g, '').slice(0, 40) || 'none'; },
  add(what, id) {
    if (!this.on()) return;
    const k = id === undefined ? what : what + ':' + this.place(id);
    this.counts[k] = (this.counts[k] || 0) + 1; this.n++;
    if (this.n >= 40) this.send();
  },
  error(msg) {
    if (!this.on()) return;
    msg = String(msg || 'unknown error').replace(/\s+/g, ' ').slice(0, 110);
    if (Object.keys(this.errors).length >= 10 && !this.errors[msg]) return;
    this.errors[msg] = (this.errors[msg] || 0) + 1; this.n++;
  },
  /* one small message; a failed one is kept and tried again with the next */
  send() {
    if (!this.n || !this.on() || this.quiet()) return;
    const counts = this.counts, errors = this.errors;
    this.counts = {}; this.errors = {}; this.n = 0;
    const body = JSON.stringify({ type: 'counts', counts, errors });
    const back = () => {
      for (const k in counts) this.counts[k] = (this.counts[k] || 0) + counts[k];
      for (const k in errors) this.errors[k] = (this.errors[k] || 0) + errors[k];
      this.n = Object.keys(this.counts).length + Object.keys(this.errors).length;
    };
    try { fetch(this.URL, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).then(r => { if (!r.ok) back(); }, back); } catch (e) { back(); }
  },
  /* a report the player chose to send; the answer says plainly whether it went */
  report(reason, note, place) {
    const body = JSON.stringify({ type: 'report', reason, note: String(note || '').slice(0, 240), place: this.place(place) === 'none' ? (typeof UI !== 'undefined' ? UI.screen : '') : this.place(place), v: CONFIG.version, app: this.app(), input: this.input() });
    return fetch(this.URL, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' } })
      .then(r => { if (!r.ok) throw new Error('the server answered ' + r.status); });
  },
  start() {
    this.add('open'); this.add('app:' + this.app()); this.add('v:' + CONFIG.version.replace(/[^0-9.]/g, ''));
    window.addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) this.error(e.message + (e.filename ? ' @ ' + e.filename.split('/').pop().split('?')[0] + ':' + e.lineno : '')); });
    window.addEventListener('unhandledrejection', e => { const r = e.reason; this.error('promise: ' + (r && (r.message || r.name) || r)); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.send(); });
    window.addEventListener('pagehide', () => this.send());
  }
};

/* ==== REPORT A PROBLEM: tap a reason, add a few words if you like ==== */
const ProblemReport = {
  open(place, back) {
    const reasons = [['too-hard', 'Too hard'], ['mic', 'The mic does not hear me'], ['broke', 'Something broke'], ['other', 'Something else']];
    let pick = '';
    const o = UI.overlay(`<h2>Report a problem</h2><p>What happened?</p>
      <div class="menu mid" id="rpWhy">${reasons.map(r => `<button class="btn small" data-r="${r[0]}">${r[1]}</button>`).join('')}</div>
      <p><textarea id="rpNote" maxlength="240" rows="3" style="width:100%" placeholder="Tell us more (you can skip this)" aria-label="Tell us more"></textarea></p>
      <p class="muted">Please do not write your name or where you live.</p>
      <p id="rpMsg" aria-live="polite"></p>
      <div class="row-end mid"><button class="btn ghost" id="rpBack">Back</button><button class="btn gold" id="rpSend" disabled>Send</button></div>`);
    $$('[data-r]', o).forEach(b => b.onclick = () => { Snd.fx('tap'); pick = b.dataset.r; $$('[data-r]', o).forEach(x => x.classList.toggle('gold', x === b)); $('#rpSend', o).disabled = false; });
    const done = () => { UI.closeOverlay(); if (back) back(); };
    $('#rpBack', o).onclick = () => { Snd.fx('tap'); done(); };
    $('#rpSend', o).onclick = () => {
      if (!pick) return;
      const s = $('#rpSend', o), msg = $('#rpMsg', o); s.disabled = true; msg.className = ''; msg.textContent = 'Sending...';
      Stats.report(pick, $('#rpNote', o).value.trim(), place).then(() => {
        msg.className = 'ok'; msg.textContent = 'Thank you! Your report was sent.'; s.hidden = true; $('#rpBack', o).textContent = 'Done';
      }, e => {
        msg.className = 'err'; msg.textContent = 'It could not be sent (' + (e && e.message || 'no internet') + '). Check the internet and tap Send again.'; s.disabled = false;
      });
    };
  }
};

Stats.start();
