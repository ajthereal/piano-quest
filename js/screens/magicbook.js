/* ==== MAGIC BOOK: what each spell does, and the "new magic" moment after a battle that teaches one ==== */
'use strict';
const Pet = { name: () => CONFIG.edition === 'family' ? 'Caty' : 'Mochi' };
const MagicBook = {
  open(back) {
    const rows = Object.keys(MAGIC).filter(id => Prog.knows(id) || id === 'heal' || id === 'shield').map(id => {
      const m = MAGIC[id], open = Prog.knows(id), song = GREAT_SONGS.indexOf(id) >= 0, on = song && Prog.song() === id;
      return `<div class="book-row${open ? '' : ' locked'}">${pxIcon(open ? m.icon : 'lock')}<div><b>${m.name}</b> ${m.cost ? pxIcon('gem').repeat(m.cost) : ''}<p>${open ? m.about : 'Win more battles in Melody Meadow to learn this.'}</p></div>${song && open ? `<button class="btn small${on ? ' gold' : ''}" data-song="${id}">${on ? 'Equipped' : 'Equip'}</button>` : ''}</div>`;
    }).join('');
    const o = UI.overlay(`<h2>How magic works</h2><p>Tap a spell at any time. The next notes you play cast it. Get enough notes right and it works. Too few and it fizzles, but you get the gem back.</p>
      <p>Win gems ${pxIcon('gem')} by playing an Attack with every note right.</p>${rows}<div class="row-end"><button class="btn gold" id="mbOk">Got it</button></div>`);
    $$('[data-song]', o).forEach(b => b.onclick = () => { Store.d.song = b.dataset.song; Store.save(); Snd.fx('tap'); MagicBook.open(back); });
    $('#mbOk', o).onclick = () => { UI.closeOverlay(); if (back) back(); };
  },
  /* shown on the map after the battle that teaches it (also for saves from before magic existed) */
  news(done) {
    const ids = Prog.newMagic(); if (!ids.length) { done && done(); return false; }
    const id = ids[0], m = MAGIC[id], heal = id === 'heal';
    Store.d.learned[id] = true; if (GREAT_SONGS.indexOf(id) >= 0) Store.d.song = id; Store.save();
    const o = UI.overlay(`<div class="learn"><div class="learn-art">${heal ? '<div class="slot" data-spr="kitten" data-anim="cheer"></div>' : pxIcon(m.icon)}</div>
      <h2>New magic: ${m.name}!</h2>${heal ? `<p>A little kitten named ${Pet.name()} has been following your music. She knows healing magic!</p>` : ''}<p>${m.about}</p>
      <p class="muted">Tap ${m.name} in a battle, then play the notes to cast it. It costs ${m.cost} ${m.cost > 1 ? 'gems' : 'gem'}.</p><div class="row-end"><button class="btn gold" id="lnOk">${ids.length > 1 ? 'Next' : 'Let\'s go!'}</button></div></div>`, 'victory');
    Snd.fx('heal');
    $('#lnOk', o).onclick = () => { UI.closeOverlay(); Snd.fx('tap'); MagicBook.news(done); };
    return true;
  }
};
