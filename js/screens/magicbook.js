/* ==== MAGIC BOOK: what each spell does, and the "new magic" moment after a battle that teaches one ==== */
'use strict';
const Pet = { name: () => CONFIG.edition === 'family' ? 'Caty' : 'Mochi' };
const MagicBook = {
  /* a window over whatever is on screen, so a paused battle stays where it was */
  open(back) {
    const cards = Object.keys(MAGIC).filter(id => Prog.knows(id) || id === 'heal' || id === 'shield').map(id => {
      const m = MAGIC[id], open = Prog.knows(id), song = GREAT_SONGS.indexOf(id) >= 0, on = song && Prog.song() === id;
      return `<div class="spell-card${open ? '' : ' locked'}${on ? ' on' : ''}">${pxIcon(open ? m.icon : 'lock')}<div><b>${m.name}</b> <span class="cost" aria-label="${m.cost} gems">${m.cost ? pxIcon('gem').repeat(m.cost) : ''}</span><p>${open ? m.about : 'Win more battles in Melody Meadow to learn this.'}</p>
        ${song && open && Prog.songs().length > 1 ? `<button class="btn small${on ? ' gold' : ''}" data-song="${id}">${on ? 'In use' : 'Use this one'}</button>` : ''}</div></div>`;
    }).join('');
    const o = UI.overlay(`<h2>Magic book</h2><p>Tap a spell in a battle. The next notes you play cast it. Too few right notes and it fizzles, but you keep the gem.</p>
      <p>Play an Attack with every note right to win a gem ${pxIcon('gem')}</p><div class="spell-list">${cards}</div><div class="row-end"><button class="btn gold" id="mbOk">Close the book</button></div>`, 'book');
    $('.dlg', o).classList.add('paper');
    $$('[data-song]', o).forEach(b => b.onclick = () => { Store.d.song = b.dataset.song; Store.save(); Snd.fx('tap'); MagicBook.open(back); });
    $('#mbOk', o).onclick = () => { Snd.fx('page'); UI.closeOverlay(); if (back) back(); };
  },
  /* shown on the map after the battle that teaches it (also for saves from before magic existed) */
  news(done) {
    const ids = Prog.newMagic(); if (!ids.length) { done && done(); return false; }
    const id = ids[0], m = MAGIC[id], heal = id === 'heal';
    Store.d.learned[id] = true; if (GREAT_SONGS.indexOf(id) >= 0) Store.d.song = id; Store.save();
    const o = UI.overlay(`<div class="learn"><div class="learn-art"><i class="rays"></i>${heal ? '<div class="slot" data-spr="kitten" data-anim="cheer"></div>' : pxIcon(m.icon)}</div>
      <p class="muted">New magic</p><h2>${m.name}</h2>${heal ? `<p>A kitten named ${Pet.name()} has been following your music. She knows healing magic!</p>` : ''}<p>${m.about}</p>
      <p class="muted">In a battle, tap ${m.name} and play the notes. It costs ${m.cost} ${m.cost > 1 ? 'gems' : 'gem'}.</p><div class="row-end"><button class="btn gold" id="lnOk">${ids.length > 1 ? 'Next' : 'Let\'s go!'}</button></div></div>`, 'victory');
    Snd.fx('heal');
    $('#lnOk', o).onclick = () => { UI.closeOverlay(); Snd.fx('tap'); MagicBook.news(done); };
    return true;
  }
};
