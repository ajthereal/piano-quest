/* ==== FRIENDS: every monster you win over joins the choir. Tap one and it sings a note of a chord ==== */
'use strict';
const Friends = {
  met() { const s = {}; WORLDS.forEach(w => w.nodes.forEach(n => { if (Store.wd(w.id).beaten[n.id]) s[n.enemy] = true; })); return s; },
  count() { return Object.keys(this.met()).length; },
  open() {
    Music.stop(); Band.stop();
    const met = this.met(), all = Object.keys(ENEMIES);
    const lands = WORLDS.filter(w => Prog.worldOpen(w)).map(w => {
      const ids = [...new Set(w.nodes.map(n => n.enemy))];
      return `<h3 class="ch-land" style="--wc:${w.color}">${w.name}</h3><div class="choir">${ids.map(id => `<button class="friend${met[id] ? '' : ' unknown'}" data-id="${id}">${monSlot(id)}<span>${met[id] ? ENEMIES[id].name.replace(/^The /, '') : 'Not yet'}</span></button>`).join('')}</div>`;
    }).join('');
    UI.show(`<div class="screen friends"><div class="topbar"><button class="btn small ghost" id="frBack">Back</button><span class="area-name">Your choir · ${this.count()} of ${all.length}</span><button class="btn small" id="frAll"${this.count() < 2 ? ' disabled' : ''}>Sing together</button></div>
      <div class="friends-list"><p class="hint">They were only under the Noise King's spell. Tap a friend to hear it sing.</p>
      <div class="choir"><button class="friend pet" data-id="kitten"><div class="slot" data-spr="kitten"></div><span>${Pet.name()}</span></button></div>${lands}</div></div>`, 'friends');
    $('#frBack').onclick = () => Title.open();
    $$('.friend').forEach((b, k) => b.onclick = () => this.sing(b, k));
    $('#frAll').onclick = () => $$('.friend:not(.unknown)').forEach((b, k) => setTimeout(() => { if (UI.screen === 'friends') this.sing(b, k); }, k * 170));
  },
  sing(b, k) {
    if (b.classList.contains('unknown')) { Snd.fx('miss'); return; }
    const pet = b.dataset.id === 'kitten', chord = [0, 4, 7, 9, 12, 14, 16, 19], big = !pet && WORLDS.some(w => w.nodes.some(n => n.boss && n.enemy === b.dataset.id));
    const m = pet ? 88 : (big ? 48 : 60) + chord[k % chord.length], v = ['flute', 'epiano', 'strings', 'bell', 'chip', 'vibes'][k % 6];
    Snd.safe(c => { Voice[pet ? 'flute' : v](m, c.currentTime + 0.02, 0.7, 0.16, Snd.sfx); });
    const sp = $('.slot', b)._spr; if (sp && pet) sp.play('cheer', true);
    b.classList.remove('sing'); void b.offsetWidth; b.classList.add('sing');
  }
};
