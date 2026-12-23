/* ==== MIDI: a piano cable. Web MIDI where the browser has it, and a bridge for the iPad app ====
   The app calls window.PQMidi.note(number, velocity, time) and window.PQMidi.devices([names]),
   or sends the events 'pqmidi-note' and 'pqmidi-devices' with the same values in `detail`.
   Where neither exists (iPhone Safari) this stays quiet: the mic and the on-screen keys do the work. */
'use strict';
const Midi = {
  state: 'none',   // none: not possible here | off: not asked yet | ask | wait: no piano plugged in | on | err
  names: [], onNote: null, onChange: null, access: null,
  label() {
    return { none: 'A piano cable does not work here. Use the mic or the on-screen keys.', off: 'Piano cable: not checked yet.', ask: 'Tap Allow to use a piano cable.',
      wait: 'No piano cable found. Plug one in any time.', on: 'Piano connected: ' + (this.names[0] || 'MIDI keyboard') + '.', err: 'The piano cable could not be used. Use the mic or the on-screen keys.' }[this.state];
  },
  set(state) {
    this.state = state;
    if (this.onChange) this.onChange();
    if (typeof UI !== 'undefined' && UI.micChanged) UI.micChanged();
  },
  start() {
    if (this.state !== 'off' && this.state !== 'err') return;
    this.set('ask');
    let p;
    try { p = navigator.requestMIDIAccess(); } catch (e) { return this.set('err'); }
    p.then(a => { this.access = a; a.onstatechange = () => this.plugged(); this.plugged(); }, () => this.set('err'));
  },
  /* a piano was plugged in or pulled out */
  plugged() {
    const inputs = [...this.access.inputs.values()].filter(i => i.state !== 'disconnected');
    inputs.forEach(i => { i.onmidimessage = e => this.message(e.data, e.timeStamp); });
    this.devices(inputs.map(i => i.name));
  },
  devices(names) {
    this.names = (names || []).filter(n => !/midi through/i.test(n || ''));
    this.set(this.names.length ? 'on' : 'wait');
  },
  message(d, time) { if ((d[0] & 0xf0) === 0x90 && d[2] > 0) this.note(d[1], d[2], time); },
  /* one key pressed. A time that is not on this page's clock is replaced by now */
  note(midi, velocity, time) {
    if (velocity === 0) return;
    if (this.state !== 'on') this.set('on');
    const now = performance.now(), t = typeof time === 'number' && time > now - 1000 && time <= now + 50 ? time : now;
    if (this.onNote) this.onNote(+midi, t - ((typeof Store !== 'undefined' && Store.d && Store.d.midiLat) || 0), velocity);
  }
};
if (typeof navigator !== 'undefined' && navigator.requestMIDIAccess) Midi.state = 'off';
window.PQMidi = {
  note: (midi, velocity, time) => Midi.note(midi, velocity === undefined ? 64 : velocity, time),
  devices: names => Midi.devices(names)
};
if (window.addEventListener) {
  window.addEventListener('pqmidi-note', e => { const d = e.detail || {}; window.PQMidi.note(d.midi, d.velocity, d.time); });
  window.addEventListener('pqmidi-devices', e => Midi.devices((e.detail || {}).names));
}
