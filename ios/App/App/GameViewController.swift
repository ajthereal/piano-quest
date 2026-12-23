import UIKit
import WebKit
import Capacitor

/* The game's web view, with our own native part added.
   The sound session is left to WebKit on purpose: it plays and records in its own process and picks the category itself,
   so setting AVAudioSession here could not be relied on and might break its recording. */
class GameViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(MidiPlugin())
        webView?.configuration.userContentController.addUserScript(
            WKUserScript(source: Self.midiGlue, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    /* Passes the digital piano on to the game: js/audio/midi.js listens for the events 'pqmidi-note' and
       'pqmidi-devices' on the window. Note times are moved to the page's own clock (performance.now). */
    private static let midiGlue = #"""
    document.addEventListener('DOMContentLoaded', function () {
      var piano = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PQMidi;
      if (!piano) return;
      var tell = function (name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail })); };
      piano.addListener('note', function (e) {
        if (e.on) tell('pqmidi-note', { midi: e.note, velocity: e.velocity, time: performance.now() - Math.max(0, Date.now() - e.time) });
      });
      piano.addListener('sources', function (e) { tell('pqmidi-devices', { names: e.names }); });
      piano.start().then(function (r) {
        if (r.available) tell('pqmidi-devices', { names: r.sources });
      }).catch(function (err) { console.error('PQMidi could not start', err); });
    });
    """#
}
