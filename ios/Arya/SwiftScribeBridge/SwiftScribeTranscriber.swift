import Foundation
import Speech
import AVFoundation

// MARK: - Protocols

protocol SwiftScribeTranscriberDelegate: AnyObject {
    func transcriber(_ transcriber: SwiftScribeTranscriber, didReceiveTranscription result: SwiftScribeTranscriptionResult)
    func transcriber(_ transcriber: SwiftScribeTranscriber, didEncounterError error: Error)
}

// MARK: - SwiftScribeTranscriber

class SwiftScribeTranscriber {
    
    // MARK: - Properties
    
    weak var delegate: SwiftScribeTranscriberDelegate?
    
    private var speechRecognizer: SFSpeechRecognizer?
    private var recognitionRequest: SFSpeechAudioBufferRecognitionRequest?
    private var recognitionTask: SFSpeechRecognitionTask?
    private var isTranscribing: Bool = false
    
    // Word count tracking for AI insights
    private var lastProcessedWordCount = 0
    private let wordsPerAIInsight = 10
    
    // MARK: - Initialization
    
    init() {
        setupSpeechRecognizer()
    }
    
    private func setupSpeechRecognizer() {
        print("[SwiftScribeTranscriber] Setting up speech recognizer...")
        
        // Initialize speech recognizer with device locale
        speechRecognizer = SFSpeechRecognizer(locale: Locale.current)
        
        guard let speechRecognizer = speechRecognizer else {
            print("[SwiftScribeTranscriber] ERROR: Speech recognizer not available for current locale: \(Locale.current.identifier)")
            print("[SwiftScribeTranscriber] Available locales: \(SFSpeechRecognizer.supportedLocales())")
            return
        }
        
        if !speechRecognizer.isAvailable {
            print("[SwiftScribeTranscriber] ERROR: Speech recognizer not available")
            print("[SwiftScribeTranscriber] Speech recognition may be disabled in Settings > Privacy & Security > Speech Recognition")
        } else {
            print("[SwiftScribeTranscriber] Speech recognizer ready for locale: \(speechRecognizer.locale.identifier)")
        }
    }
    
    // MARK: - Public Methods
    
    func startTranscription() async throws {
        print("[SwiftScribeTranscriber] Starting transcription...")
        
        guard let speechRecognizer = speechRecognizer else {
            throw SwiftScribeTranscriberError.transcriptionFailed
        }
        
        guard speechRecognizer.isAvailable else {
            throw SwiftScribeTranscriberError.transcriptionFailed
        }
        
        guard !isTranscribing else {
            print("[SwiftScribeTranscriber] Already transcribing")
            return
        }
        
        // Create recognition request
        recognitionRequest = SFSpeechAudioBufferRecognitionRequest()
        
        guard let recognitionRequest = recognitionRequest else {
            throw SwiftScribeTranscriberError.transcriptionFailed
        }
        
        recognitionRequest.shouldReportPartialResults = true
        recognitionRequest.requiresOnDeviceRecognition = false // Use cloud for better accuracy
        
        // Start recognition task
        recognitionTask = speechRecognizer.recognitionTask(with: recognitionRequest) { [weak self] result, error in
            guard let self = self else { return }
            
            if let error = error {
                print("[SwiftScribeTranscriber] Recognition error: \(error)")
                self.delegate?.transcriber(self, didEncounterError: error)
                return
            }
            
            if let result = result {
                let transcriptionResult = SwiftScribeTranscriptionResult(
                    text: result.bestTranscription.formattedString,
                    isFinal: result.isFinal,
                    timestamp: Date()
                )
                
                print("[SwiftScribeTranscriber] Transcription: \(transcriptionResult.text) (final: \(transcriptionResult.isFinal))")
                self.delegate?.transcriber(self, didReceiveTranscription: transcriptionResult)
                
                // Trigger AI insight every 10 words
                self.checkAndTriggerAIInsight(for: result.bestTranscription.formattedString)
            }
        }
        
        isTranscribing = true
        print("[SwiftScribeTranscriber] Transcription started successfully")
    }
    
    func stopTranscription() async throws {
        print("[SwiftScribeTranscriber] Stopping transcription...")
        
        recognitionTask?.cancel()
        recognitionTask = nil
        recognitionRequest = nil
        isTranscribing = false
        
        print("[SwiftScribeTranscriber] Transcription stopped successfully")
    }
    
    func processAudioBuffer(_ buffer: AVAudioPCMBuffer) async {
        guard let recognitionRequest = recognitionRequest else { return }
        
        // Validate buffer format before appending
        guard buffer.frameLength > 0 else {
            print("[SwiftScribeTranscriber] Warning: Empty audio buffer received")
            return
        }
        
        // Check if buffer format is compatible
        guard buffer.format.sampleRate > 0 && buffer.format.channelCount > 0 else {
            print("[SwiftScribeTranscriber] Warning: Invalid buffer format - sampleRate: \(buffer.format.sampleRate), channelCount: \(buffer.format.channelCount)")
            return
        }
        
        // Append audio buffer to recognition request
        do {
            recognitionRequest.append(buffer)
        } catch {
            print("[SwiftScribeTranscriber] Error appending audio buffer: \(error)")
            self.delegate?.transcriber(self, didEncounterError: error)
        }
    }
    
    // MARK: - Permission Methods
    
    func checkPermissions() async -> (audioPermission: Bool, speechPermission: Bool, allGranted: Bool) {
        print("[SwiftScribeTranscriber] Checking permissions...")
        
        // Ensure audio session is configured before checking permissions
        do {
            let session = AVAudioSession.sharedInstance()
            if session.category != .playAndRecord {
                print("[SwiftScribeTranscriber] Audio session not configured, configuring now...")
                try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
                try session.setActive(true, options: .notifyOthersOnDeactivation)
                print("[SwiftScribeTranscriber] Audio session configured for permission check")
            }
        } catch {
            print("[SwiftScribeTranscriber] WARNING: Failed to configure audio session for permission check: \(error)")
        }
        
        let audioPermission: Bool
        if #available(iOS 17.0, *) {
            audioPermission = AVAudioApplication.shared.recordPermission == .granted
        } else {
            audioPermission = AVAudioSession.sharedInstance().recordPermission == .granted
        }
        let speechPermission = SFSpeechRecognizer.authorizationStatus() == .authorized
        
        print("[SwiftScribeTranscriber] Permission check result: audio=\(audioPermission), speech=\(speechPermission)")
        
        return (
            audioPermission: audioPermission,
            speechPermission: speechPermission,
            allGranted: audioPermission && speechPermission
        )
    }
    
    func requestPermissions() async -> (audioPermission: Bool, speechPermission: Bool, allGranted: Bool) {
        print("[SwiftScribeTranscriber] Requesting permissions...")
        
        // Ensure audio session is configured before requesting permissions
        do {
            let session = AVAudioSession.sharedInstance()
            if session.category != .playAndRecord {
                print("[SwiftScribeTranscriber] Configuring audio session before permission request...")
                try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
                try session.setActive(true, options: .notifyOthersOnDeactivation)
                print("[SwiftScribeTranscriber] Audio session configured for permission request")
            }
        } catch {
            print("[SwiftScribeTranscriber] WARNING: Failed to configure audio session for permission request: \(error)")
        }
        
        // Request audio permission
        let audioPermission: Bool
        if #available(iOS 17.0, *) {
            audioPermission = await withCheckedContinuation { continuation in
                AVAudioApplication.requestRecordPermission { granted in
                    print("[SwiftScribeTranscriber] Audio permission request result: \(granted)")
                    continuation.resume(returning: granted)
                }
            }
        } else {
            audioPermission = await withCheckedContinuation { continuation in
                AVAudioSession.sharedInstance().requestRecordPermission { granted in
                    print("[SwiftScribeTranscriber] Audio permission request result: \(granted)")
                    continuation.resume(returning: granted)
                }
            }
        }
        
        // Request speech recognition permission
        let speechPermission = await withCheckedContinuation { continuation in
            SFSpeechRecognizer.requestAuthorization { status in
                let granted = status == .authorized
                print("[SwiftScribeTranscriber] Speech permission request result: \(granted) (status: \(status.rawValue))")
                continuation.resume(returning: granted)
            }
        }
        
        // Validate permissions after request
        let finalResult = (
            audioPermission: audioPermission,
            speechPermission: speechPermission,
            allGranted: audioPermission && speechPermission
        )
        
        print("[SwiftScribeTranscriber] Final permission result: audio=\(finalResult.audioPermission), speech=\(finalResult.speechPermission), all=\(finalResult.allGranted)")
        
        return finalResult
    }
    
    // MARK: - Word Count Based AI Insight Triggering
    
    private func checkAndTriggerAIInsight(for text: String) {
        let words = text.components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        let currentWordCount = words.count
        
        print("[SwiftScribeTranscriber] Current word count: \(currentWordCount), last processed: \(lastProcessedWordCount)")
        
        // Check if we've added enough new words to trigger an AI insight
        if currentWordCount >= lastProcessedWordCount + wordsPerAIInsight {
            // Extract the new words since last processing
            let startIndex = max(0, lastProcessedWordCount)
            let endIndex = min(words.count, startIndex + wordsPerAIInsight)
            let newWords = Array(words[startIndex..<endIndex])
            let newText = newWords.joined(separator: " ")
            
            print("[SwiftScribeTranscriber] Triggering AI insight for \(newWords.count) new words: '\(newText)'")
            
            // Update the last processed count
            lastProcessedWordCount = endIndex
            
            // Send AI insight trigger event
            DispatchQueue.main.async {
                // Create a custom event for AI insight trigger
                let aiTriggerEvent = [
                    "type": "aiInsightTrigger",
                    "text": newText,
                    "wordCount": newWords.count,
                    "timestamp": Date().timeIntervalSince1970
                ] as [String : Any]
                
                // Use NotificationCenter to communicate with SwiftScribeBridge
                NotificationCenter.default.post(name: NSNotification.Name("SwiftScribeAIInsightTrigger"), object: aiTriggerEvent)
            }
        }
    }
    
    func resetWordCount() {
        lastProcessedWordCount = 0
        print("[SwiftScribeTranscriber] Word count reset")
    }
}

// MARK: - Error Types

enum SwiftScribeTranscriberError: Error, LocalizedError {
    case transcriptionFailed
    case permissionDenied
    case audioEngineFailed
    
    var errorDescription: String? {
        switch self {
        case .transcriptionFailed:
            return "Transcription failed"
        case .permissionDenied:
            return "Required permissions not granted"
        case .audioEngineFailed:
            return "Audio engine failed to start"
        }
    }
}