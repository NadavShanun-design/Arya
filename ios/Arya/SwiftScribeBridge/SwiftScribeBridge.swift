import Foundation
import React
import Speech
import AVFoundation

// MARK: - Error Types
enum SwiftScribeBridgeError: Error, LocalizedError {
    case componentNotInitialized
    case permissionDenied
    case transcriptionFailed
    case aiGenerationFailed
    
    var errorDescription: String? {
        switch self {
        case .componentNotInitialized:
            return "SwiftScribe component not properly initialized"
        case .permissionDenied:
            return "Required permissions not granted"
        case .transcriptionFailed:
            return "Transcription process failed"
        case .aiGenerationFailed:
            return "AI insight generation failed"
        }
    }
}

// MARK: - Error Information Structure
struct ErrorInfo {
    let category: String
    let userMessage: String
    let canRetry: Bool
    let requiresSettings: Bool
}

@objc(SwiftScribeBridge)
class SwiftScribeBridge: RCTEventEmitter, SwiftScribeTranscriberDelegate, SwiftScribeRecorderDelegate, SwiftScribeDiarizerDelegate, AIInsightQueueDelegate {
    
    
    // MARK: - Properties
    
    private var transcriber: SwiftScribeTranscriber?
    private var recorder: SwiftScribeRecorder?
    private var diarizer: SwiftScribeDiarizer?
    private var aiInsightQueue: AIInsightQueue?
    
    // MARK: - Initialization
    
    override init() {
        super.init()
        setupComponents()
        
        // Listen for word-count based AI insight triggers
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleAIInsightTrigger(_:)),
            name: NSNotification.Name("SwiftScribeAIInsightTrigger"),
            object: nil
        )
    }
    
    deinit {
        NotificationCenter.default.removeObserver(self)
    }
    
    private func setupComponents() {
        // Initialize transcriber
        transcriber = SwiftScribeTranscriber()
        transcriber?.delegate = self
        
        // Initialize recorder
        recorder = SwiftScribeRecorder()
        recorder?.delegate = self
        
        // Initialize diarizer
        diarizer = SwiftScribeDiarizer()
        diarizer?.delegate = self
        
        // Initialize AI insight queue
        aiInsightQueue = AIInsightQueue()
        aiInsightQueue?.delegate = self
        
        print("[SwiftScribeBridge] Components initialized successfully")
    }
    
    // MARK: - Profile Context Management
    
    @objc func setProfileContext(_ profileContext: String, 
                                resolver resolve: @escaping RCTPromiseResolveBlock, 
                                rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Setting profile context: \(profileContext)")
        
        // Store the profile context for use in AI insights
        UserDefaults.standard.set(profileContext, forKey: "user_profile_context")
        
        // Verify it was stored correctly
        if let stored = UserDefaults.standard.string(forKey: "user_profile_context") {
            print("[SwiftScribeBridge] Profile context stored successfully: \(stored)")
        } else {
            print("[SwiftScribeBridge] ERROR: Failed to store profile context")
        }
        
        resolve(["success": true, "message": "Profile context set successfully"])
    }
    
    // MARK: - RCTEventEmitter Required Methods
    
    override func supportedEvents() -> [String] {
        return [
            "onTranscriptionUpdate",
            "onSpeakerUpdate", 
            "onAIInsightUpdate",
            "onRecordingStateChange",
            "onError"
        ]
    }
    
    // MARK: - React Native Methods
    
    @objc func startTranscription(_ resolve: @escaping RCTPromiseResolveBlock,
                                  rejecter reject: @escaping RCTPromiseRejectBlock) {
        let debugId = UUID().uuidString.prefix(8)
        let startTime = Date()
        print("[SwiftScribeBridge][\(debugId)] Starting transcription...")
        
        // Ensure we're on the main queue for promise resolution
        DispatchQueue.main.async {
            Task {
                do {
                    print("[SwiftScribeBridge][\(debugId)] Checking component initialization...")
                    // Check if components are initialized
                    guard let transcriber = self.transcriber, let recorder = self.recorder else {
                        print("[SwiftScribeBridge][\(debugId)] ERROR: Components not initialized")
                        print("[SwiftScribeBridge][\(debugId)] Transcriber: \(self.transcriber != nil)")
                        print("[SwiftScribeBridge][\(debugId)] Recorder: \(self.recorder != nil)")
                        throw SwiftScribeBridgeError.componentNotInitialized
                    }
                    print("[SwiftScribeBridge][\(debugId)] Components initialized successfully")
                    
                    // Check permissions first
                    print("[SwiftScribeBridge][\(debugId)] Checking permissions...")
                    let permissions = await transcriber.checkPermissions()
                    print("[SwiftScribeBridge][\(debugId)] Permission check result: audio=\(permissions.audioPermission), speech=\(permissions.speechPermission), all=\(permissions.allGranted)")
                    
                    if permissions.allGranted {
                        print("[SwiftScribeBridge][\(debugId)] Permissions already granted")
                    } else {
                        print("[SwiftScribeBridge][\(debugId)] Requesting permissions...")
                        let requestedPermissions = await transcriber.requestPermissions()
                        print("[SwiftScribeBridge][\(debugId)] Permission request result: audio=\(requestedPermissions.audioPermission), speech=\(requestedPermissions.speechPermission), all=\(requestedPermissions.allGranted)")
                        guard requestedPermissions.allGranted else {
                            print("[SwiftScribeBridge][\(debugId)] ERROR: Permissions denied after request")
                            throw SwiftScribeBridgeError.permissionDenied
                        }
                        print("[SwiftScribeBridge][\(debugId)] Permissions granted")
                    }
                    
                    // Start transcription - immediate error feedback
                    print("[SwiftScribeBridge][\(debugId)] Starting transcriber...")
                    do {
                        try await transcriber.startTranscription()
                        print("[SwiftScribeBridge][\(debugId)] Transcriber started successfully")
                        
                        // Reset word count for AI insights
                        transcriber.resetWordCount()
                    } catch {
                        print("[SwiftScribeBridge][\(debugId)] ERROR: Transcriber failed to start: \(error)")
                        throw error
                    }
                    
                    // Start recording - immediate error feedback
                    print("[SwiftScribeBridge][\(debugId)] Starting recorder...")
                    do {
                        try await recorder.startRecording()
                        print("[SwiftScribeBridge][\(debugId)] Recorder started successfully")
                    } catch {
                        print("[SwiftScribeBridge][\(debugId)] ERROR: Recorder failed to start: \(error)")
                        throw error
                    }
                    
                    let duration = Date().timeIntervalSince(startTime)
                    print("[SwiftScribeBridge][\(debugId)] All components started successfully in \(duration)s")
                    
                    // Send success event on main queue
                    DispatchQueue.main.async {
                        self.sendEvent(withName: "onRecordingStateChange", body: [
                            "isRecording": true,
                            "timestamp": Date().timeIntervalSince1970,
                            "debugId": String(debugId),
                            "duration": duration
                        ])
                        
                        resolve(["success": true, "message": "Transcription started", "debugId": String(debugId), "duration": duration])
                    }
                } catch {
                    let duration = Date().timeIntervalSince(startTime)
                    print("[SwiftScribeBridge][\(debugId)] ERROR starting transcription after \(duration)s: \(error)")
                    print("[SwiftScribeBridge][\(debugId)] Error type: \(type(of: error))")
                    print("[SwiftScribeBridge][\(debugId)] Error description: \(error.localizedDescription)")
                    
                    // Enhanced error categorization
                    let errorInfo = self.categorizeError(error, debugId: String(debugId))
                    
                    if let nsError = error as NSError? {
                        print("[SwiftScribeBridge][\(debugId)] Error domain: \(nsError.domain), code: \(nsError.code)")
                        print("[SwiftScribeBridge][\(debugId)] Error userInfo: \(nsError.userInfo)")
                    }
                    
                    DispatchQueue.main.async {
                        self.sendEvent(withName: "onError", body: [
                            "error": error.localizedDescription,
                            "component": "SwiftScribeBridge",
                            "timestamp": Date().timeIntervalSince1970,
                            "debugId": String(debugId),
                            "duration": duration,
                            "errorType": String(describing: type(of: error)),
                            "category": errorInfo.category,
                            "userMessage": errorInfo.userMessage,
                            "canRetry": errorInfo.canRetry,
                            "requiresSettings": errorInfo.requiresSettings
                        ])
                        reject("TRANSCRIPTION_ERROR", errorInfo.userMessage, error)
                    }
                }
            }
        }
    }
    
    @objc func stopTranscription(_ resolve: @escaping RCTPromiseResolveBlock,
                                 rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Stopping transcription...")
        
        DispatchQueue.main.async {
            Task {
                do {
                    // Check if components are initialized
                    guard let transcriber = self.transcriber, let recorder = self.recorder else {
                        throw SwiftScribeBridgeError.componentNotInitialized
                    }
                    
                    // Stop recording
                    try await recorder.stopRecording()
                    print("[SwiftScribeBridge] Recorder stopped")
                    
                    // Stop transcription
                    try await transcriber.stopTranscription()
                    print("[SwiftScribeBridge] Transcriber stopped")
                    
                    // Clear any pending AI tasks
                    self.aiInsightQueue?.flushQueue()
                    
                    // Send success event on main queue
                    DispatchQueue.main.async {
                        self.sendEvent(withName: "onRecordingStateChange", body: [
                            "isRecording": false,
                            "timestamp": Date().timeIntervalSince1970
                        ])
                        
                        resolve(["success": true, "message": "Transcription stopped"])
                    }
                } catch {
                    print("[SwiftScribeBridge] Error stopping transcription: \(error)")
                    
                    DispatchQueue.main.async {
                        self.sendEvent(withName: "onError", body: [
                            "error": error.localizedDescription,
                            "component": "SwiftScribeBridge",
                            "timestamp": Date().timeIntervalSince1970
                        ])
                        reject("STOP_TRANSCRIPTION_ERROR", error.localizedDescription, error)
                    }
                }
            }
        }
    }
    
    @objc func generateAIInsight(_ sentence: NSString,
                                 resolver resolve: @escaping RCTPromiseResolveBlock,
                                 rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Generating AI insight for: \(sentence)")
        
        DispatchQueue.main.async {
            Task {
                // Add sentence to AI insight queue
                self.aiInsightQueue?.addSentence(sentence as String)
                
                resolve(["success": true, "message": "AI insight generation started"])
            }
        }
    }
    
    // MARK: - Word Count Based AI Insight Trigger Handler
    
    @objc private func handleAIInsightTrigger(_ notification: Notification) {
        guard let userInfo = notification.object as? [String: Any],
              let text = userInfo["text"] as? String,
              let wordCount = userInfo["wordCount"] as? Int else {
            print("[SwiftScribeBridge] Invalid AI insight trigger notification")
            return
        }
        
        print("[SwiftScribeBridge] Received AI insight trigger for \(wordCount) words: '\(text)'")
        
        // Add to AI insight queue
        aiInsightQueue?.addSentence(text)
    }
    
    @objc func checkPermissions(_ resolve: @escaping RCTPromiseResolveBlock,
                               rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Checking permissions...")
        
        DispatchQueue.main.async {
            Task {
                do {
                    guard let transcriber = self.transcriber else {
                        let fallback = ["audioPermission": false, "speechPermission": false, "allGranted": false]
                        print("[SwiftScribeBridge] Transcriber not initialized, using fallback")
                        DispatchQueue.main.async {
                            resolve(fallback)
                        }
                        return
                    }
                    
                    let permissions = await transcriber.checkPermissions()
                    let result = [
                        "audioPermission": permissions.audioPermission,
                        "speechPermission": permissions.speechPermission,
                        "allGranted": permissions.allGranted
                    ]
                    print("[SwiftScribeBridge] Permissions result: \(result)")
                    
                    DispatchQueue.main.async {
                        resolve(result)
                    }
                } catch {
                    print("[SwiftScribeBridge] Error checking permissions: \(error)")
                    let fallback = ["audioPermission": false, "speechPermission": false, "allGranted": false]
                    DispatchQueue.main.async {
                        resolve(fallback)
                    }
                }
            }
        }
    }
    
    @objc func requestPermissions(_ resolve: @escaping RCTPromiseResolveBlock,
                                 rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Requesting permissions...")
        
        DispatchQueue.main.async {
            Task {
                do {
                    guard let transcriber = self.transcriber else {
                        let fallback = ["audioPermission": false, "speechPermission": false, "allGranted": false]
                        print("[SwiftScribeBridge] Transcriber not initialized, using fallback")
                        DispatchQueue.main.async {
                            resolve(fallback)
                        }
                        return
                    }
                    
                    let permissions = await transcriber.requestPermissions()
                    let result = [
                        "audioPermission": permissions.audioPermission,
                        "speechPermission": permissions.speechPermission,
                        "allGranted": permissions.allGranted
                    ]
                    print("[SwiftScribeBridge] Request permissions result: \(result)")
                    
                    DispatchQueue.main.async {
                        resolve(result)
                    }
                } catch {
                    print("[SwiftScribeBridge] Error requesting permissions: \(error)")
                    let fallback = ["audioPermission": false, "speechPermission": false, "allGranted": false]
                    DispatchQueue.main.async {
                        resolve(fallback)
                    }
                }
            }
        }
    }
    
    @objc func testBridge(_ resolve: @escaping RCTPromiseResolveBlock,
                          rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] testBridge called")
        DispatchQueue.main.async {
            resolve(["success": true, "message": "SwiftScribeBridge is reachable!"])
        }
    }
    
    // MARK: - Static Methods
    
    override static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    // MARK: - SwiftScribeTranscriberDelegate
    
    func transcriber(_ transcriber: SwiftScribeTranscriber, didReceiveTranscription result: SwiftScribeTranscriptionResult) {
        print("[SwiftScribeBridge] Received transcription: \(result.text) (final: \(result.isFinal))")
        
        sendEvent(withName: "onTranscriptionUpdate", body: [
            "text": result.text,
            "isFinal": result.isFinal,
            "timestamp": result.timestamp.timeIntervalSince1970
        ])
        
        if result.isFinal {
            // Add sentence to AI insight queue
            aiInsightQueue?.addSentence(result.text)
        }
    }
    
    func transcriber(_ transcriber: SwiftScribeTranscriber, didEncounterError error: Error) {
        print("[SwiftScribeBridge] Transcriber error: \(error)")
        
        sendEvent(withName: "onError", body: [
            "error": error.localizedDescription,
            "component": "SwiftScribeTranscriber",
            "timestamp": Date().timeIntervalSince1970
        ])
    }
    
    // MARK: - SwiftScribeRecorderDelegate
    
    func recorder(_ recorder: SwiftScribeRecorder, didReceiveAudioBuffer buffer: AVAudioPCMBuffer) {
        // Forward audio buffer to transcriber and diarizer
        Task {
            await transcriber?.processAudioBuffer(buffer)
            await diarizer?.processAudioBuffer(buffer)
        }
    }
    
    func recorder(_ recorder: SwiftScribeRecorder, didEncounterError error: Error) {
        print("[SwiftScribeBridge] Recorder error: \(error)")
        
        sendEvent(withName: "onError", body: [
            "error": error.localizedDescription,
            "component": "SwiftScribeRecorder",
            "timestamp": Date().timeIntervalSince1970
        ])
    }
    
    // MARK: - SwiftScribeDiarizerDelegate
    
    func diarizer(_ diarizer: SwiftScribeDiarizer, didDetectSpeaker speaker: SwiftScribeSpeaker) {
        print("[SwiftScribeBridge] Speaker detected: \(speaker.name) (confidence: \(speaker.confidence))")
        
        sendEvent(withName: "onSpeakerUpdate", body: [
            "speakerId": speaker.id,
            "speakerName": speaker.name,
            "confidence": speaker.confidence,
            "timestamp": Date().timeIntervalSince1970
        ])
    }
    
    // MARK: - AIInsightQueueDelegate
    
    func aiInsightQueue(_ queue: AIInsightQueue, didGenerateInsight insight: SwiftScribeAIInsight) {
        print("[SwiftScribeBridge] AI insight generated: \(insight.insight)")
        
        sendEvent(withName: "onAIInsightUpdate", body: [
            "sentence": insight.sentence,
            "insight": insight.insight,
            "timestamp": insight.timestamp.timeIntervalSince1970
        ])
    }
    
    func aiInsightQueue(_ queue: AIInsightQueue, didEncounterError error: Error, forSentence sentence: String) {
        print("[SwiftScribeBridge] AI insight error for sentence '\(sentence)': \(error)")
        
        sendEvent(withName: "onError", body: [
            "error": error.localizedDescription,
            "component": "AIInsightQueue",
            "timestamp": Date().timeIntervalSince1970
        ])
    }
    
    // MARK: - Error Categorization
    
    private func categorizeError(_ error: Error, debugId: String) -> ErrorInfo {
        print("[SwiftScribeBridge][\(debugId)] Categorizing error: \(error)")
        
        // Check for specific OSStatus errors
        if let nsError = error as NSError? {
            // OSStatus error 561017449 - Audio session/engine error
            if nsError.domain == "NSOSStatusErrorDomain" && nsError.code == 561017449 {
                return ErrorInfo(
                    category: "audio_session_error",
                    userMessage: "Audio recording failed to start. Please try again or restart the app.",
                    canRetry: true,
                    requiresSettings: false
                )
            }
            
            // Other common OSStatus errors
            if nsError.domain == "NSOSStatusErrorDomain" {
                return ErrorInfo(
                    category: "audio_system_error",
                    userMessage: "Audio system error occurred. Please check your microphone permissions and try again.",
                    canRetry: true,
                    requiresSettings: true
                )
            }
            
            // Permission errors
            if nsError.domain == "AVFoundationErrorDomain" {
                return ErrorInfo(
                    category: "permission_error",
                    userMessage: "Microphone permission is required. Please enable it in Settings.",
                    canRetry: false,
                    requiresSettings: true
                )
            }
        }
        
        // Check for custom SwiftScribe errors
        if let swiftScribeError = error as? SwiftScribeBridgeError {
            switch swiftScribeError {
            case .permissionDenied:
                return ErrorInfo(
                    category: "permission_error",
                    userMessage: "Microphone and speech recognition permissions are required. Please enable them in Settings.",
                    canRetry: false,
                    requiresSettings: true
                )
            case .componentNotInitialized:
                return ErrorInfo(
                    category: "initialization_error",
                    userMessage: "App initialization failed. Please restart the app.",
                    canRetry: true,
                    requiresSettings: false
                )
            case .transcriptionFailed:
                return ErrorInfo(
                    category: "transcription_error",
                    userMessage: "Speech recognition failed. Please check your internet connection and try again.",
                    canRetry: true,
                    requiresSettings: false
                )
            case .aiGenerationFailed:
                return ErrorInfo(
                    category: "ai_error",
                    userMessage: "AI insight generation failed. Please check your internet connection.",
                    canRetry: true,
                    requiresSettings: false
                )
            }
        }
        
        // Generic error fallback
        return ErrorInfo(
            category: "unknown_error",
            userMessage: "An unexpected error occurred. Please try again.",
            canRetry: true,
            requiresSettings: false
        )
    }
}