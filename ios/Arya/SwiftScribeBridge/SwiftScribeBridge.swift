import Foundation
import React
import Speech
import AVFoundation
import SwiftUI

@objc(SwiftScribeBridge)
class SwiftScribeBridge: RCTEventEmitter {
    
    // MARK: - Properties
    private var transcriber: SwiftScribeTranscriber?
    private var recorder: SwiftScribeRecorder?
    private var diarizer: SwiftScribeDiarizer?
    private var aiQueue: AIInsightQueue?
    
    // Real-time event emission
    override func supportedEvents() -> [String]! {
        return [
            "onTranscriptionStart",
            "onTranscriptionUpdate", 
            "onTranscriptionFinal",
            "onSpeakerChange",
            "onAIInsight",
            "onRecordingStateChange",
            "onError"
        ]
    }
    
    // MARK: - React Native Bridge Methods
    
    @objc func startTranscription(_ resolve: @escaping RCTPromiseResolveBlock,
                                rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Starting transcription...")
        
        Task {
            do {
                // Initialize components
                try await initializeComponents()
                
                // Start recording and transcription
                try await startRecording()
                
                // Send success event
                sendEvent(withName: "onRecordingStateChange", body: [
                    "isRecording": true,
                    "timestamp": Date().timeIntervalSince1970
                ])
                
                resolve(["success": true, "message": "Transcription started"])
            } catch {
                print("[SwiftScribeBridge] Error starting transcription: \(error)")
                reject("TRANSCRIPTION_ERROR", error.localizedDescription, error)
            }
        }
    }
    
    @objc func stopTranscription(_ resolve: @escaping RCTPromiseResolveBlock,
                               rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Stopping transcription...")
        
        Task {
            do {
                // Stop recording and finalize transcription
                try await stopRecording()
                
                // Send success event
                sendEvent(withName: "onRecordingStateChange", body: [
                    "isRecording": false,
                    "timestamp": Date().timeIntervalSince1970
                ])
                
                resolve(["success": true, "message": "Transcription stopped"])
            } catch {
                print("[SwiftScribeBridge] Error stopping transcription: \(error)")
                reject("TRANSCRIPTION_ERROR", error.localizedDescription, error)
            }
        }
    }
    
    @objc func generateAIInsight(_ sentence: String,
                               resolver resolve: @escaping RCTPromiseResolveBlock,
                               rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Generating AI insight for: \(sentence)")
        
        Task {
            do {
                let insight = try await generateMedicalInsight(for: sentence)
                
                // Send insight event
                sendEvent(withName: "onAIInsight", body: [
                    "sentence": sentence,
                    "insight": insight,
                    "timestamp": Date().timeIntervalSince1970
                ])
                
                resolve(["insight": insight])
            } catch {
                print("[SwiftScribeBridge] Error generating AI insight: \(error)")
                reject("AI_ERROR", error.localizedDescription, error)
            }
        }
    }
    
    @objc func checkPermissions(_ resolve: @escaping RCTPromiseResolveBlock,
                              rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Checking permissions...")
        
        Task {
            let audioPermission = await checkAudioPermission()
            let speechPermission = await checkSpeechPermission()
            
            resolve([
                "audioPermission": audioPermission,
                "speechPermission": speechPermission,
                "allGranted": audioPermission && speechPermission
            ])
        }
    }
    
    @objc func requestPermissions(_ resolve: @escaping RCTPromiseResolveBlock,
                                rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("[SwiftScribeBridge] Requesting permissions...")
        
        Task {
            do {
                let audioGranted = try await requestAudioPermission()
                let speechGranted = try await requestSpeechPermission()
                
                resolve([
                    "audioPermission": audioGranted,
                    "speechPermission": speechGranted,
                    "allGranted": audioGranted && speechGranted
                ])
            } catch {
                reject("PERMISSION_ERROR", error.localizedDescription, error)
            }
        }
    }
    
    // MARK: - Private Methods
    
    private func initializeComponents() async throws {
        print("[SwiftScribeBridge] Initializing components...")
        
        // Initialize transcriber
        transcriber = SwiftScribeTranscriber()
        transcriber?.delegate = self
        
        // Initialize recorder
        recorder = SwiftScribeRecorder()
        recorder?.delegate = self
        
        // Initialize diarizer
        diarizer = SwiftScribeDiarizer()
        diarizer?.delegate = self
        
        // Initialize AI queue
        aiQueue = AIInsightQueue()
        aiQueue?.delegate = self
        
        // Set up transcriber
        try await transcriber?.setup()
        
        print("[SwiftScribeBridge] Components initialized successfully")
    }
    
    private func startRecording() async throws {
        print("[SwiftScribeBridge] Starting recording...")
        
        guard let recorder = recorder else {
            throw SwiftScribeError.componentNotInitialized
        }
        
        try await recorder.startRecording()
        
        sendEvent(withName: "onTranscriptionStart", body: [
            "timestamp": Date().timeIntervalSince1970
        ])
    }
    
    private func stopRecording() async throws {
        print("[SwiftScribeBridge] Stopping recording...")
        
        guard let recorder = recorder else {
            throw SwiftScribeError.componentNotInitialized
        }
        
        try await recorder.stopRecording()
    }
    
    private func generateMedicalInsight(for sentence: String) async throws -> String {
        // For now, return a placeholder. We'll implement Foundation Models integration later
        let insights = [
            "Consider asking your doctor about this medication's side effects.",
            "This sounds like an important point to discuss further with your healthcare provider.",
            "You might want to ask about alternative treatment options.",
            "This is worth bringing up in your next appointment.",
            "Consider asking for clarification on this medical term."
        ]
        
        // Simulate processing delay
        try await Task.sleep(nanoseconds: 500_000_000) // 0.5 seconds
        
        return insights.randomElement() ?? "This is an important point to discuss with your doctor."
    }
    
    // MARK: - Permission Methods
    
    private func checkAudioPermission() async -> Bool {
        switch AVAudioSession.sharedInstance().recordPermission {
        case .granted:
            return true
        case .denied, .undetermined:
            return false
        @unknown default:
            return false
        }
    }
    
    private func checkSpeechPermission() async -> Bool {
        switch SFSpeechRecognizer.authorizationStatus() {
        case .authorized:
            return true
        case .denied, .restricted, .notDetermined:
            return false
        @unknown default:
            return false
        }
    }
    
    private func requestAudioPermission() async throws -> Bool {
        return await withCheckedContinuation { continuation in
            AVAudioSession.sharedInstance().requestRecordPermission { granted in
                continuation.resume(returning: granted)
            }
        }
    }
    
    private func requestSpeechPermission() async throws -> Bool {
        return await withCheckedContinuation { continuation in
            SFSpeechRecognizer.requestAuthorization { status in
                continuation.resume(returning: status == .authorized)
            }
        }
    }
}

// MARK: - SwiftScribeTranscriberDelegate

extension SwiftScribeBridge: SwiftScribeTranscriberDelegate {
    func transcriber(_ transcriber: SwiftScribeTranscriber, didUpdateTranscript text: String, isFinal: Bool) {
        print("[SwiftScribeBridge] Transcript update: \(text) (final: \(isFinal))")
        
        let eventName = isFinal ? "onTranscriptionFinal" : "onTranscriptionUpdate"
        sendEvent(withName: eventName, body: [
            "text": text,
            "isFinal": isFinal,
            "timestamp": Date().timeIntervalSince1970
        ])
        
        // Queue AI insight for finalized sentences
        if isFinal {
            aiQueue?.enqueueSentence(text)
        }
    }
    
    func transcriber(_ transcriber: SwiftScribeTranscriber, didEncounterError error: Error) {
        print("[SwiftScribeBridge] Transcriber error: \(error)")
        sendEvent(withName: "onError", body: [
            "error": error.localizedDescription,
            "component": "transcriber",
            "timestamp": Date().timeIntervalSince1970
        ])
    }
}

// MARK: - SwiftScribeRecorderDelegate

extension SwiftScribeBridge: SwiftScribeRecorderDelegate {
    func recorder(_ recorder: SwiftScribeRecorder, didProcessAudioBuffer buffer: AVAudioPCMBuffer) {
        // Forward audio buffer to diarizer
        Task {
            await diarizer?.processAudioBuffer(buffer)
        }
    }
    
    func recorder(_ recorder: SwiftScribeRecorder, didEncounterError error: Error) {
        print("[SwiftScribeBridge] Recorder error: \(error)")
        sendEvent(withName: "onError", body: [
            "error": error.localizedDescription,
            "component": "recorder",
            "timestamp": Date().timeIntervalSince1970
        ])
    }
}

// MARK: - SwiftScribeDiarizerDelegate

extension SwiftScribeBridge: SwiftScribeDiarizerDelegate {
    func diarizer(_ diarizer: SwiftScribeDiarizer, didDetectSpeaker speaker: SwiftScribeSpeaker) {
        print("[SwiftScribeBridge] Speaker detected: \(speaker.name)")
        
        sendEvent(withName: "onSpeakerChange", body: [
            "speakerId": speaker.id,
            "speakerName": speaker.name,
            "confidence": speaker.confidence,
            "timestamp": Date().timeIntervalSince1970
        ])
    }
}

// MARK: - AIInsightQueueDelegate

extension SwiftScribeBridge: AIInsightQueueDelegate {
    func aiQueue(_ queue: AIInsightQueue, didGenerateInsight insight: String, for sentence: String) {
        print("[SwiftScribeBridge] AI insight generated: \(insight)")
        
        sendEvent(withName: "onAIInsight", body: [
            "sentence": sentence,
            "insight": insight,
            "timestamp": Date().timeIntervalSince1970
        ])
    }
    
    func aiQueue(_ queue: AIInsightQueue, didEncounterError error: Error, for sentence: String) {
        print("[SwiftScribeBridge] AI queue error for sentence '\(sentence)': \(error)")
        // Don't send error events for AI failures - they're not critical
    }
}

// MARK: - Error Types

enum SwiftScribeError: Error, LocalizedError {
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
