'use strict';
/* ---- a world's guardian is freed ---- */
const Chapter = {
  freed(w, stars, xp, lv) {
    const last = WORLDS.indexOf(w) === WORLDS.length - 1, g = w.guardian || {};
    UI.overlay(`<h2>${w.name} is free!</h2><p>The noise falls away from ${g.name || 'the guardian'}. ${g.song ? `${esc(Store.d.name)} gets ${g.song} back` : 'A Great Song comes home'}${g.spell ? ` and learns new magic: <b>${g.spell}</b>` : ''}.</p>
      <p>${UI.starsHtml(stars)} · +${xp} XP</p>${lv || ''}<div class="row-end"><button class="btn gold" id="cOk">${last ? 'The end?' : 'Onward'}</button></div>`, 'victory');
    $('#cOk').onclick = () => { UI.closeOverlay(); if (last) Ending.open(); else Worlds.open(); };
  }
};
const Ending = {
  open() {
    Store.d.won = true; Store.save();
    UI.show(`<div class="screen story bg-meadow"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="story-box win"><h2>The songs are free!</h2><p>Every Great Song flies home. Birds sing again, rivers hum, and the whole of Melodia dances.</p><p>Thank you, ${esc(Store.d.name)}, bard of Melodia!</p>
      <div class="row-end"><button class="btn gold" id="eMap">Back to the worlds</button></div></div><div class="story-art">${heroSlot()}</div></div>`, 'ending');
    Music.play(SONGS.ending);
    $('#eMap').onclick = () => Worlds.open();
  }
};
