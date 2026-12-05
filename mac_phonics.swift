import Foundation
import CoreServices
import AVFoundation

struct LookupResult: Codable {
    var word: String
    var headword: String
    var ipaAmE: String
    var ipaBrE: String
    var zh: String
}

func extractMatch(_ text: String, pattern: String) -> String {
    guard let re = try? NSRegularExpression(pattern: pattern, options: []) else { return "" }
    let range = NSRange(text.startIndex..., in: text)
    if let m = re.firstMatch(in: text, options: [], range: range), m.numberOfRanges > 1,
       let r = Range(m.range(at: 1), in: text) {
        return String(text[r]).trimmingCharacters(in: .whitespacesAndNewlines)
    }
    return ""
}

func findOxfordDictionary() -> AnyObject? {
    guard let handle = dlopen("/System/Library/Frameworks/CoreServices.framework/CoreServices", RTLD_LAZY),
          let symAvail = dlsym(handle, "DCSCopyAvailableDictionaries"),
          let symName = dlsym(handle, "DCSDictionaryGetName") else {
        return nil
    }
    typealias CopyAvailFn = @convention(c) () -> Unmanaged<CFSet>?
    typealias GetNameFn = @convention(c) (AnyObject) -> Unmanaged<CFString>?
    let copyAvail = unsafeBitCast(symAvail, to: CopyAvailFn.self)
    let getName = unsafeBitCast(symName, to: GetNameFn.self)

    guard let set = copyAvail()?.takeRetainedValue() as? Set<AnyHashable> else { return nil }
    var fallbackOxford: AnyObject? = nil
    for d in set {
        let obj = d as AnyObject
        let name = (getName(obj)?.takeUnretainedValue() as String?) ?? ""
        if name.contains("牛津英汉") || (name.contains("Oxford") && name.contains("Chinese")) {
            return obj
        }
        if fallbackOxford == nil && (name.contains("Oxford Dictionary of English") || name.contains("New Oxford American")) {
            fallbackOxford = obj
        }
    }
    return fallbackOxford
}

func copyRawDefinition(_ word: String) -> String? {
    let cfStr = word as CFString
    let range = CFRangeMake(0, word.count)
    if let ox = findOxfordDictionary(),
       let handle = dlopen("/System/Library/Frameworks/CoreServices.framework/CoreServices", RTLD_LAZY),
       let symDef = dlsym(handle, "DCSCopyTextDefinition") {
        typealias CopyDefFn = @convention(c) (AnyObject?, CFString, CFRange) -> Unmanaged<CFString>?
        let copyDef = unsafeBitCast(symDef, to: CopyDefFn.self)
        if let raw = copyDef(ox, cfStr, range)?.takeRetainedValue() as String?, !raw.isEmpty {
            return raw
        }
    }
    return DCSCopyTextDefinition(nil, cfStr, range)?.takeRetainedValue() as String?
}

func lookupWord(_ word: String) -> LookupResult {
    guard let rawDef = copyRawDefinition(word) else {
        return LookupResult(word: word, headword: "", ipaAmE: "", ipaBrE: "", zh: "")
    }
    let head = rawDef.components(separatedBy: "|").first?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    // Extract AmE and BrE IPA from Oxford English-Chinese Dictionary format:
    // "play | BrE pleɪ, AmE pleɪ | ..." or "cartilage | BrE ˈkɑːtɪlɪdʒ, AmE ˈkɑrdəlɪdʒ |"
    let ipaAmE = extractMatch(rawDef, pattern: #"AmE\s+([^,|;\n]+)"#)
    let ipaBrE = extractMatch(rawDef, pattern: #"BrE\s+([^,|;\n]+)"#)
    // Extract first short Chinese gloss (2-8 CJK characters after ① or noun/verb)
    let zh = extractMatch(rawDef, pattern: #"([\u4e00-\u9fff]{1,8})"#)
    return LookupResult(word: word, headword: head, ipaAmE: ipaAmE, ipaBrE: ipaBrE, zh: zh)
}

func synthIPA(ipa: String, text: String, outWavPath: String, rate: Float = 0.54) -> Bool {
    let synth = AVSpeechSynthesizer()
    let utt: AVSpeechUtterance
    let trimmedIpa = ipa.trimmingCharacters(in: .whitespacesAndNewlines)
    if !trimmedIpa.isEmpty {
        let baseText = text.isEmpty ? "a" : text
        let attr = NSMutableAttributedString(string: baseText)
        attr.addAttribute(
            NSAttributedString.Key(rawValue: AVSpeechSynthesisIPANotationAttribute),
            value: trimmedIpa,
            range: NSRange(location: 0, length: baseText.utf16.count)
        )
        utt = AVSpeechUtterance(attributedString: attr)
    } else {
        utt = AVSpeechUtterance(string: text)
    }

    // Keep speaker identity consistent (prefer Samantha Enhanced/Premium if installed, else Samantha)
    let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language == "en-US" }
    let preferred = voices.first(where: { $0.name.contains("Samantha") && ($0.quality == .premium || $0.quality == .enhanced) })
        ?? voices.first(where: { $0.name.contains("Samantha") })
        ?? AVSpeechSynthesisVoice(language: "en-US")
    utt.voice = preferred
    utt.rate = min(max(rate, 0.35), 0.72)
    utt.volume = 1.0

    let tmpCaf = outWavPath + ".caf"
    var outFile: AVAudioFile? = nil
    var frames = 0
    var finished = false

    synth.write(utt) { buffer in
        guard let pcm = buffer as? AVAudioPCMBuffer else { return }
        if pcm.frameLength == 0 {
            finished = true
            return
        }
        if outFile == nil {
            outFile = try? AVAudioFile(forWriting: URL(fileURLWithPath: tmpCaf), settings: pcm.format.settings)
        }
        try? outFile?.write(from: pcm)
        frames += Int(pcm.frameLength)
    }

    let deadline = Date().addingTimeInterval(4.5)
    while !finished && Date() < deadline {
        RunLoop.current.run(mode: .default, before: Date().addingTimeInterval(0.03))
    }
    outFile = nil

    guard frames > 0 else {
        try? FileManager.default.removeItem(atPath: tmpCaf)
        return false
    }

    // Convert CAF -> standard 16-bit PCM WAV for universal browser Audio() playback
    let proc = Process()
    proc.executableURL = URL(fileURLWithPath: "/usr/bin/afconvert")
    proc.arguments = ["-f", "WAVE", "-d", "LEI16@22050", tmpCaf, outWavPath]
    try? proc.run()
    proc.waitUntilExit()
    try? FileManager.default.removeItem(atPath: tmpCaf)
    return proc.terminationStatus == 0 && FileManager.default.fileExists(atPath: outWavPath)
}

let args = CommandLine.arguments
if args.count < 3 {
    fputs("Usage:\n  mac_phonics lookup <word>\n  mac_phonics speak <ipa> <text> <out.wav> [rate]\n", stderr)
    exit(1)
}

let cmd = args[1]
if cmd == "lookup" {
    let res = lookupWord(args[2])
    let enc = JSONEncoder()
    if let data = try? enc.encode(res), let s = String(data: data, encoding: .utf8) {
        print(s)
    }
} else if cmd == "speak" {
    if args.count < 5 { exit(2) }
    let rate: Float = (args.count >= 6 ? Float(args[5]) : nil) ?? 0.54
    let ok = synthIPA(ipa: args[2], text: args[3], outWavPath: args[4], rate: rate)
    exit(ok ? 0 : 3)
} else {
    exit(1)
}
