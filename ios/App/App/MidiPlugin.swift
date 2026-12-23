import Foundation
import Capacitor
import CoreMIDI
import CoreAudioKit

/* Digital pianos (cable or Bluetooth). Safari's engine has no Web MIDI on iPhone and iPad, so the app asks CoreMIDI.
   In the game this is window.PQMidi (see GameViewController):
     start()  -> { available, sources: [names] }      stop()      pair()  (Apple's own Bluetooth MIDI list)
     addListener('note', f)      f({ note, velocity, on, time })     time: milliseconds since 1970, when the key moved
     addListener('sources', f)   f({ names: [...] })                  a keyboard was plugged in or pulled out
   Everything below the MARK runs on the main thread, except `received`. */
@objc(MidiPlugin)
public class MidiPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MidiPlugin"
    public let jsName = "PQMidi"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pair", returnType: CAPPluginReturnPromise)
    ]

    private var client = MIDIClientRef()
    private var port = MIDIPortRef()
    private var connected = Set<MIDIEndpointRef>()
    private var names: [String] = []

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.listen() {
                call.resolve(["available": true, "sources": self.names])
            } else {
                call.resolve(["available": false, "sources": [String](),
                              "message": "The app could not listen to your keyboard. Close the app and open it again."])
            }
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.unlisten()
            call.resolve()
        }
    }

    @objc func pair(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            #if targetEnvironment(simulator)
            call.reject("Bluetooth pianos cannot be paired in the simulator.")
            #else
            guard let host = self.bridge?.viewController, host.presentedViewController == nil else {
                call.reject("The Bluetooth list could not open. Please try again.")
                return
            }
            let list = CABTMIDICentralViewController()
            list.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak list] _ in
                list?.dismiss(animated: true)
            })
            let sheet = UINavigationController(rootViewController: list)
            sheet.modalPresentationStyle = .formSheet
            host.present(sheet, animated: true) { call.resolve() }
            #endif
        }
    }

    // MARK: - CoreMIDI

    private func listen() -> Bool {
        if port != 0 { rescan(); return true }
        var status = MIDIClientCreateWithBlock("Piano Quest" as CFString, &client) { [weak self] message in
            // a device came or went
            if message.pointee.messageID == .msgSetupChanged {
                DispatchQueue.main.async { self?.rescan() }
            }
        }
        guard status == noErr else { unlisten(); return false }
        status = MIDIInputPortCreateWithProtocol(client, "Piano Quest in" as CFString, ._1_0, &port) { [weak self] list, _ in
            self?.received(list)
        }
        guard status == noErr else { unlisten(); return false }
        rescan()
        return true
    }

    private func unlisten() {
        connected.forEach { MIDIPortDisconnectSource(port, $0) }
        connected.removeAll()
        if port != 0 { MIDIPortDispose(port) }
        if client != 0 { MIDIClientDispose(client) }
        port = 0
        client = 0
        names = []
    }

    /// Connects every keyboard that is there now and forgets the ones that left.
    private func rescan() {
        guard port != 0 else { return }
        var present = Set<MIDIEndpointRef>()
        var found: [String] = []
        for index in 0..<MIDIGetNumberOfSources() {
            let source = MIDIGetSource(index)
            var offline: Int32 = 0
            MIDIObjectGetIntegerProperty(source, kMIDIPropertyOffline, &offline)
            var text: Unmanaged<CFString>?
            MIDIObjectGetStringProperty(source, kMIDIPropertyDisplayName, &text)
            let name = text?.takeRetainedValue() as String? ?? "Keyboard"
            // iOS always lists a "Network Session" port: it is not a piano
            if source == 0 || offline != 0 || name.hasPrefix("Network Session") { continue }
            if !connected.contains(source) && MIDIPortConnectSource(port, source, nil) != noErr { continue }
            present.insert(source)
            found.append(name)
        }
        connected.subtracting(present).forEach { MIDIPortDisconnectSource(port, $0) }
        connected = present
        if found != names {
            names = found
            notifyListeners("sources", data: ["names": found])
        }
    }

    /// Called on CoreMIDI's own thread. The port asks for MIDI 1.0, so a note is one 32-bit word of type 2.
    private func received(_ list: UnsafePointer<MIDIEventList>) {
        var notes: [[String: Any]] = []
        var clock = mach_timebase_info_data_t()
        mach_timebase_info(&clock)
        let now = mach_absolute_time()
        let wallNow = Date().timeIntervalSince1970 * 1000

        // where things sit in Apple's structs (packed to 4 bytes): the first packet in the list, the words in a packet
        let first = 8
        let body = 12
        var packet = UnsafeRawPointer(list).advanced(by: first).assumingMemoryBound(to: MIDIEventPacket.self)

        for _ in 0..<list.pointee.numPackets {
            let stamp = packet.pointee.timeStamp
            let age = stamp == 0 || stamp > now ? 0 : Double(now - stamp) * Double(clock.numer) / Double(clock.denom) / 1_000_000
            let words = UnsafeRawPointer(packet).advanced(by: body).assumingMemoryBound(to: UInt32.self)
            let count = Int(packet.pointee.wordCount)
            var i = 0
            while i < count {
                let word = words[i]
                let type = word >> 28
                if type == 0x2 {
                    let status = (word >> 16) & 0xF0
                    let note = Int((word >> 8) & 0x7F)
                    let velocity = Int(word & 0x7F)
                    if status == 0x90 || status == 0x80 {
                        notes.append(["note": note, "velocity": velocity,
                                      "on": status == 0x90 && velocity > 0, "time": wallNow - age])
                    }
                }
                // how many words each message type takes
                switch type {
                case 0x0, 0x1, 0x2, 0x6, 0x7: i += 1
                case 0x3, 0x4, 0x8, 0x9, 0xA: i += 2
                case 0xB, 0xC: i += 3
                default: i += 4
                }
            }
            packet = UnsafePointer(MIDIEventPacketNext(packet))
        }

        if notes.isEmpty { return }
        DispatchQueue.main.async { [weak self] in
            notes.forEach { self?.notifyListeners("note", data: $0) }
        }
    }

    deinit {
        unlisten()
    }
}
