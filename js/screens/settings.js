'use strict';
/* ---- Settings ---- */
const Settings = {
  open() {
    const d = Store.d;
    const o = UI.overlay(`<h2>Settings</h2>
      <label class="row">Hero name <input type="text" id="seName" maxlength="14" value="${esc(d.name)}"></label>
      <label class="row">Challenge <select id="seCh">${Object.keys(CHALLENGE).map(k => `<option value="${k}">${CHALLENGE[k].name}</option>`).join('')}</select></label><p class="muted small" id="seChInfo"></p>
      <label class="row">Tempo <select id="seTempo"><option value="0.8">Slower</option><option value="1">Normal</option><option value="1.15">Faster</option></select></label>
      <label class="row">Show note names under the notes <input type="checkbox" id="seNames" ${d.names ? 'checked' : ''}></label>
      <label class="row">On-screen keys <select id="seKeys"><option value="auto">When the mic is off</option><option value="always">Always</option><option value="never">Never</option></select></label>
      <label class="row">Timing delay <input type="range" id="seLat" min="0" max="300" step="5" value="${d.lat}"> <span id="seLatTxt">${d.lat} ms</span></label>
      <p class="muted small">Put the iPad or iPhone on the piano stand. No sound on iPhone? Turn off silent mode. The Practice Room has the mic check and a timing check.</p>
      <p class="muted small">Your microphone sound never leaves this device and is never recorded. Version ${CONFIG.version}</p>
      ${CONFIG.edition === 'family' ? '<p><a class="btn small link" href="studio.html">Composer Studio (for Dad)</a></p>' : ''}<p class="muted small"><a href="privacy.html">Privacy</a> · <a href="credits.html">Credits</a></p>
      <div class="row-end"><button class="btn danger small" id="seReset">Reset progress</button>${Profiles.list().length > 1 && !FAMILY.some(f => f.id === Store.who) ? '<button class="btn danger small" id="seDel">Remove this bard</button>' : ''}<button class="btn gold" id="seOk">Done</button></div>`);
    $('#seTempo', o).value = String(d.tempo); $('#seKeys', o).value = d.keys;
    const chInfo = () => { $('#seChInfo', o).textContent = CHALLENGE[$('#seCh', o).value].about; };
    $('#seCh', o).value = d.challenge; $('#seCh', o).onchange = chInfo; chInfo();
    const del = $('#seDel', o); if (del) del.onclick = () => { if (confirm(`Remove ${d.name} and all their progress? This cannot be undone.`)) { Profiles.remove(Store.who); UI.closeOverlay(); Store.load(null); Select.open(); } };
    $('#seLat', o).oninput = e => { $('#seLatTxt', o).textContent = e.target.value + ' ms'; };
    $('#seReset', o).onclick = () => { if (confirm('Start the quest over from level 1? This cannot be undone.')) { Store.resetProgress(); UI.closeOverlay(); Title.open(); } };
    $('#seOk', o).onclick = () => {
      d.name = ($('#seName', o).value || '').trim().slice(0, 14) || (Profiles.get(Store.who) || { name: 'Bard' }).name; d.challenge = $('#seCh', o).value;
      d.tempo = +$('#seTempo', o).value; d.names = $('#seNames', o).checked; d.keys = $('#seKeys', o).value; d.lat = +$('#seLat', o).value;
      Store.save(); UI.closeOverlay();
      if (UI.screen === 'map') MapScreen.open(); else if (UI.screen === 'title') Title.open();
    };
  }
};
