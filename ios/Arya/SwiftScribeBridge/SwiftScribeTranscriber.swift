import Foundation
import Speech
import AVFoundation
import SwiftUI

protocol SwiftScribeTranscriberDelegate: AnyObject {
    func transcriber(_ transcriber: SwiftScribeTranscriber, didUpdateTranscript text: String, isFinal: Bool)
    func transcriber(_ transcriber: SwiftScribeTranscriber, didEncounterError error: Error)
}

class SwiftScribeTranscriber {
    
    // MARK: - Properties
    weak var delegate: SwiftScribeTranscriberDelegate?
    
    private let inputSequence: AsyncStream<AnalyzerInput>
    private let inputBuilder: AsyncStream<AnalyzerInput>.Continuation
    private var transcriber: SpeechTranscriber?
    private var analyzer: SpeechAnalyzer?
    private var recognizerTask: Task<(), any Error>?
    
    var analyzerFormat: AVAudioFormat?
    let converter = BufferConverter()
    var downloadProgress: Progress?
    
    var volatileTranscript: AttributedString = ""
    var finalizedTranscript: AttributedString = ""
    
    static let locale = Locale(
        components: .init(languageCode: .english, script: nil, languageRegion: .unitedStates))
    
    // Fallback locales to try when the preferred locale isn't available
    static let fallbackLocales = [
        Locale(components: .init(languageCode: .english, script: nil, languageRegion: .unitedStates)),
        Locale(components: .init(languageCode: .english, script: nil, languageRegion: .unitedKingdom)),
        Locale(components: .init(languageCode: .english, script: nil, languageRegion: .canada)),
        Locale(components: .init(languageCode: .english, script: nil, languageRegion: .australia)),
        Locale(identifier: "en-US"),
        Locale(identifier: "en"),
        Locale.current
    ]
    
    // MARK: - Initialization
    
    init() {
        print("[SwiftScribeTranscriber] Initializing with locale: \(SwiftScribeTranscriber.locale.identifier)")
        let (stream, continuation) = AsyncStream<AnalyzerInput>.makeStream()
        self.inputSequence = stream
        self.inputBuilder = continuation
    }
    
    deinit {
        Task {
            try? await finishTranscribing()
        }
    }
    
    // MARK: - Public Methods
    
    func setup() async throws {
        print("[SwiftScribeTranscriber] Starting transcriber setup...")
        
        transcriber = SpeechTranscriber(
            locale: SwiftScribeTranscriber.locale,
            transcriptionOptions: [],
            reportingOptions: [.volatileResults],
            attributeOptions: [.audioTimeRange])
        
        guard let transcriber else {
            print("[SwiftScribeTranscriber] ERROR - Failed to create SpeechTranscriber")
            throw SwiftScribeError.transcriptionFailed
        }
        print("[SwiftScribeTranscriber] SpeechTranscriber created successfully")
        
        analyzer = SpeechAnalyzer(modules: [transcriber])
        print("[SwiftScribeTranscriber] SpeechAnalyzer created with transcriber module")
        
        do {
            print("[SwiftScribeTranscriber] Ensuring model is available...")
            try await ensureModel(transcriber: transcriber, locale: SwiftScribeTranscriber.locale)
            print("[SwiftScribeTranscriber] Model check completed successfully")
        } catch let error as SwiftScribeError {
            print("[SwiftScribeTranscriber] Model setup failed with error: \(error.localizedDescription)")
            throw error
        }
        
        self.analyzerFormat = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [
            transcriber
        ])
        print("[SwiftScribeTranscriber] Best audio format: \(String(describing: analyzerFormat))")
        
        guard analyzerFormat != nil else {
            print("[SwiftScribeTranscriber] ERROR - No compatible audio format found")
            throw SwiftScribeError.transcriptionFailed
        }
        
        recognizerTask = Task {
            print("[SwiftScribeTranscriber] Starting recognition task...")
            do {
                print("[SwiftScribeTranscriber] About to start listening for transcription results...")
                var resultCount = 0
                for try await case let result in transcriber.results {
                    resultCount += 1
                    let text = result.text
                    
                    await MainActor.run {
                        if result.isFinal {
                            finalizedTranscript += text
                            volatileTranscript = ""
                            delegate?.transcriber(self, didUpdateTranscript: String(text.characters), isFinal: true)
                        } else {
                            volatileTranscript = text
                            delegate?.transcriber(self, didUpdateTranscript: String(text.characters), isFinal: false)
                        }
                    }
                }
                print("[SwiftScribeTranscriber] Recognition task completed normally after \(resultCount) results")
            } catch {
                print("[SwiftScribeTranscriber] ERROR - Speech recognition failed: \(error.localizedDescription)")
                await MainActor.run {
                    delegate?.transcriber(self, didEncounterError: error)
                }
            }
        }
        
        do {
            try await analyzer?.start(inputSequence: inputSequence)
            print("[SwiftScribeTranscriber] SpeechAnalyzer started successfully")
        } catch {
            print("[SwiftScribeTranscriber] ERROR - Failed to start SpeechAnalyzer: \(error.localizedDescription)")
            throw error
        }
    }
    
    func streamAudioToTranscriber(_ buffer: AVAudioPCMBuffer) async throws {
        guard let analyzerFormat else {
            print("[SwiftScribeTranscriber] ERROR - No analyzer format available")
            throw SwiftScribeError.transcriptionFailed
        }
        
        let converted = try self.converter.convertBuffer(buffer, to: analyzerFormat)
        let input = AnalyzerInput(buffer: converted)
        inputBuilder.yield(input)
    }
    
    public func finishTranscribing() async throws {
        print("[SwiftScribeTranscriber] Finishing transcription...")
        inputBuilder.finish()
        try await analyzer?.finalizeAndFinishThroughEndOfInput()
        recognizerTask?.cancel()
        recognizerTask = nil
        print("[SwiftScribeTranscriber] Transcription finished and cleaned up")
    }
    
    /// Reset the transcriber for a new recording session
    public func reset() {
        print("[SwiftScribeTranscriber] Resetting transcriber - clearing transcripts")
        volatileTranscript = ""
        finalizedTranscript = ""
    }
}

// MARK: - Model Management

extension SwiftScribeTranscriber {
    public func ensureModel(transcriber: SpeechTranscriber, locale: Locale) async throws {
        print("[SwiftScribeTranscriber] Checking model availability for locale: \(locale.identifier)")
        
        // First try to download/install any needed assets
        print("[SwiftScribeTranscriber] Checking for required downloads...")
        try await downloadIfNeeded(for: transcriber)
        
        // Check supported locales
        let supportedLocales = await SpeechTranscriber.supportedLocales
        print("[SwiftScribeTranscriber] Found \(supportedLocales.count) supported locales")
        
        // If no locales are supported, try fallback approach
        if supportedLocales.isEmpty {
            print("[SwiftScribeTranscriber] WARNING - No supported locales found. Trying fallback locales...")
            
            // Try each fallback locale
            for fallbackLocale in SwiftScribeTranscriber.fallbackLocales {
                print("[SwiftScribeTranscriber] Trying fallback locale: \(fallbackLocale.identifier)")
                do {
                    try await reserveLocale(locale: fallbackLocale)
                    print("[SwiftScribeTranscriber] Successfully allocated fallback locale: \(fallbackLocale.identifier)")
                    return
                } catch {
                    print("[SwiftScribeTranscriber] Fallback locale \(fallbackLocale.identifier) failed: \(error)")
                    continue
                }
            }
            
            print("[SwiftScribeTranscriber] All fallback locales failed")
            throw SwiftScribeError.transcriptionFailed
        }
        
        // Check if preferred locale is supported
        var localeToUse = locale
        if await supported(locale: locale) {
            print("[SwiftScribeTranscriber] Preferred locale is supported: \(locale.identifier)")
        } else {
            print("[SwiftScribeTranscriber] Preferred locale not supported, trying fallbacks...")
            
            // Try to find a supported fallback locale
            var foundSupportedLocale = false
            for fallbackLocale in SwiftScribeTranscriber.fallbackLocales {
                if await supported(locale: fallbackLocale) {
                    print("[SwiftScribeTranscriber] Found supported fallback locale: \(fallbackLocale.identifier)")
                    localeToUse = fallbackLocale
                    foundSupportedLocale = true
                    break
                }
            }
            
            guard foundSupportedLocale else {
                print("[SwiftScribeTranscriber] ERROR - No supported locale found among fallbacks")
                throw SwiftScribeError.transcriptionFailed
            }
        }
        
        if await installed(locale: localeToUse) {
            print("[SwiftScribeTranscriber] Model already installed for locale: \(localeToUse.identifier)")
        } else {
            print("[SwiftScribeTranscriber] Model not installed for locale: \(localeToUse.identifier)")
        }
        
        // Always ensure locale is allocated after installation/download
        try await reserveLocale(locale: localeToUse)
    }
    
    func supported(locale: Locale) async -> Bool {
        let supported = await SpeechTranscriber.supportedLocales
        
        // Check different locale identifier formats
        let localeId = locale.identifier
        let localeBCP47 = locale.identifier(.bcp47)
        
        // Check with different formatting approaches
        let isSupported = supported.contains { supportedLocale in
            supportedLocale.identifier == localeId ||
            supportedLocale.identifier(.bcp47) == localeBCP47 ||
            supportedLocale.identifier == "en-US" ||
            supportedLocale.identifier(.bcp47) == "en-US"
        }
        
        print("[SwiftScribeTranscriber] Supported locales check - locale: \(localeId), bcp47: \(localeBCP47), supported: \(isSupported)")
        print("[SwiftScribeTranscriber] All supported locales: \(supported.map { "\($0.identifier) (\($0.identifier(.bcp47)))" })")
        
        // If no locales are supported at all, this indicates a system issue
        if supported.isEmpty {
            print("[SwiftScribeTranscriber] WARNING - No supported locales found, this may indicate a system configuration issue")
        }
        
        return isSupported
    }
    
    func installed(locale: Locale) async -> Bool {
        let installed = await Set(SpeechTranscriber.installedLocales)
        let isInstalled = installed.map { $0.identifier(.bcp47) }.contains(
            locale.identifier(.bcp47))
        print("[SwiftScribeTranscriber] Installed locales check - locale: \(locale.identifier), installed: \(isInstalled)")
        print("[SwiftScribeTranscriber] All installed locales: \(installed.map { $0.identifier(.bcp47) })")
        return isInstalled
    }
    
    func downloadIfNeeded(for module: SpeechTranscriber) async throws {
        print("[SwiftScribeTranscriber] Checking if download is needed...")
        if let downloader = try await AssetInventory.assetInstallationRequest(supporting: [module])
        {
            print("[SwiftScribeTranscriber] Download required, starting asset installation...")
            self.downloadProgress = downloader.progress
            try await downloader.downloadAndInstall()
            print("[SwiftScribeTranscriber] Asset download and installation completed")
        } else {
            print("[SwiftScribeTranscriber] No download needed")
        }
    }
    
    func reserveLocale(locale: Locale) async throws {
        print("[SwiftScribeTranscriber] Checking if locale is already allocated: \(locale.identifier)")
        let allocated = await AssetInventory.reservedLocales
        print("[SwiftScribeTranscriber] Currently allocated locales: \(allocated.map { $0.identifier })")
        
        if allocated.contains(where: { $0.identifier(.bcp47) == locale.identifier(.bcp47) }) {
            print("[SwiftScribeTranscriber] Locale already allocated: \(locale.identifier)")
            return
        }
        
        print("[SwiftScribeTranscriber] Allocating locale: \(locale.identifier)")
        try await AssetInventory.reserve(locale: locale)
        print("[SwiftScribeTranscriber] Locale allocated successfully: \(locale.identifier)")
    }
    
    func release() async {
        print("[SwiftScribeTranscriber] Deallocating locales...")
        let allocated = await AssetInventory.reservedLocales
        print("[SwiftScribeTranscriber] Allocated locales: \(allocated.map { $0.identifier })")
        for locale in allocated {
            await AssetInventory.release(reservedLocale: locale)
        }
        print("[SwiftScribeTranscriber] Deallocation completed")
    }
}
