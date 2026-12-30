import AVFoundation
import ExpoModulesCore
import Speech

public class AsrCompareModule: Module {
  private let queue = DispatchQueue(label: "asr-compare", qos: .userInitiated)

  public func definition() -> ModuleDefinition {
    Name("AsrCompare")

    AsyncFunction("tinyAsr") { (uri: URL, language: String) -> [String: Any] in
      try runTinyAsr(uri, language)
    }.runOnQueue(queue)

    AsyncFunction("apple") { (uri: URL, language: String) async throws -> [String: Any] in
      guard #available(iOS 26.0, *) else { throw failed("Apple's side needs iOS 26 or later.") }
      return try await runApple(uri, language)
    }
  }
}

private func failed(_ reason: String) -> Exception {
  Exception(name: "SpeechTestError", description: reason)
}

private func transcript(_ text: String, load: Duration, run: Duration) -> [String: Any] {
  let ms = { (d: Duration) in
    Double(d.components.seconds) * 1000 + Double(d.components.attoseconds) / 1e15
  }
  return ["text": text, "loadMs": ms(load), "runMs": ms(run)]
}

// MARK: TinyASR

private func model(_ name: String, _ type: String) throws -> String {
  let bundle = Bundle(for: AsrCompareModule.self)
    .url(forResource: "AsrModels", withExtension: "bundle")
    .flatMap(Bundle.init(url:))
  guard let path = bundle?.path(forResource: name, ofType: type) else {
    throw failed("The model \(name) is not in this build.")
  }
  return path
}

// The recording as TinyASR takes it: mono float at 16 kHz.
private func samples(_ url: URL) throws -> [Float] {
  let file = try AVAudioFile(forReading: url)
  let source = file.processingFormat
  guard
    let target = AVAudioFormat(
      commonFormat: .pcmFormatFloat32, sampleRate: 16_000, channels: 1, interleaved: false),
    let input = AVAudioPCMBuffer(pcmFormat: source, frameCapacity: AVAudioFrameCount(file.length)),
    let converter = AVAudioConverter(from: source, to: target)
  else { throw failed("The recording cannot be read.") }
  try file.read(into: input)
  let frames = Double(input.frameLength) * 16_000 / source.sampleRate
  guard
    let output = AVAudioPCMBuffer(pcmFormat: target, frameCapacity: AVAudioFrameCount(frames) + 4096)
  else { throw failed("The recording cannot be read.") }
  var fed = false
  var error: NSError?
  converter.convert(to: output, error: &error) { _, status in
    status.pointee = fed ? .endOfStream : .haveData
    defer { fed = true }
    return fed ? nil : input
  }
  if let error { throw error }
  guard let data = output.floatChannelData else { throw failed("The recording is empty.") }
  return Array(UnsafeBufferPointer(start: data[0], count: Int(output.frameLength)))
}

private struct Piece: Decodable { let text: String }

private func runTinyAsr(_ url: URL, _ language: String) throws -> [String: Any] {
  let clock = ContinuousClock()
  let started = clock.now
  var reason = [CChar](repeating: 0, count: 512)
  let asr = try model(language == "de" ? "fr-de" : "en-ru-uk", "tzf")
  let vad = try model("silero_vad", "onnx")
  guard let models = tinyasr_load_file(asr, vad, &reason, reason.count) else {
    throw failed(String(cString: reason))
  }
  defer { tinyasr_free(models) }
  var cores: Int32 = 1
  var size = MemoryLayout<Int32>.size
  sysctlbyname("hw.perflevel0.physicalcpu", &cores, &size, nil, 0)
  tinyasr_set_threads(models, UInt32(max(cores, 1)))
  let loaded = clock.now

  let pcm = try samples(url)
  guard let file = tinyasr_file_new(models, language, 0, &reason, reason.count) else {
    throw failed(String(cString: reason))
  }
  defer { tinyasr_file_free(file) }
  var words: [String] = []
  func drain() throws {
    while let json = tinyasr_file_next(file) {
      let data = Data(String(cString: json).utf8)
      words += try JSONDecoder().decode([Piece].self, from: data).map(\.text)
    }
  }
  pcm.withUnsafeBufferPointer { tinyasr_file_push(file, $0.baseAddress, $0.count) }
  try drain()
  tinyasr_file_finish(file)
  try drain()
  let text = words.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
    .joined(separator: " ")
  return transcript(text, load: loaded - started, run: clock.now - loaded)
}

// MARK: Apple

@available(iOS 26.0, *)
private func runApple(_ url: URL, _ language: String) async throws -> [String: Any] {
  let clock = ContinuousClock()
  let started = clock.now
  let wanted = Locale(identifier: language == "de" ? "de-DE" : "en-US")
  guard SpeechTranscriber.isAvailable,
    let locale = await SpeechTranscriber.supportedLocale(equivalentTo: wanted)
  else { throw failed("This device has no on-device transcriber for this language.") }
  let transcriber = SpeechTranscriber(locale: locale, preset: .transcription)
  // iOS keeps the language model. The first run for a language may download it.
  if let request = try await AssetInventory.assetInstallationRequest(supporting: [transcriber]) {
    try await request.downloadAndInstall()
  }
  let loaded = clock.now

  let file = try AVAudioFile(forReading: url)
  let analyzer = SpeechAnalyzer(modules: [transcriber])
  async let results = transcriber.results.reduce(into: "") { $0 += String($1.text.characters) }
  if let last = try await analyzer.analyzeSequence(from: file) {
    try await analyzer.finalizeAndFinish(through: last)
  } else {
    await analyzer.cancelAndFinishNow()
  }
  let text = try await results.trimmingCharacters(in: .whitespacesAndNewlines)
  return transcript(text, load: loaded - started, run: clock.now - loaded)
}
