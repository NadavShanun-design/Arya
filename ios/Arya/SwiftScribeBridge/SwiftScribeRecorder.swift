import AVFoundation
import Foundation
import SwiftUI

protocol SwiftScribeRecorderDelegate: AnyObject {
    func recorder(_ recorder: SwiftScribeRecorder, didProcessAudioBuffer buffer: AVAudioPCMBuffer)
    func recorder(_ recorder: SwiftScribeRecorder, didEncounterError error: Error)
}

class SwiftScribeRecorder {
    
    // MARK: - Properties
    weak var delegate: SwiftScribeRecorderDelegate?
    
    private var outputContinuation: AsyncStream<AudioData>.Continuation?
    private let recordingEngine: AVAudioEngine
    private var audioFile: AVAudioFile?
    var playerNode: AVAudioPlayerNode?
    
    private let url: URL
    
    // MARK: - Initialization
    
    init() {
        self.recordingEngine = AVAudioEngine()
        self.url = FileManager.default.temporaryDirectory
            .appending(component: UUID().uuidString)
            .appendingPathExtension("wav")
        
        print("[SwiftScribeRecorder] Initialized with URL: \(url)")
    }
    
    deinit {
        if recordingEngine.isRunning {
            recordingEngine.stop()
        }
        recordingEngine.inputNode.removeTap(onBus: 0)
    }
    
    // MARK: - Public Methods
    
    func startRecording() async throws {
        print("[SwiftScribeRecorder] Starting recording session")
        
        guard await isAuthorized() else {
            print("[SwiftScribeRecorder] Recording authorization failed")
            throw SwiftScribeError.permissionDenied
        }
        
        // Set up audio session for both iOS and macOS
        do {
            try setUpAudioSession()
            print("[SwiftScribeRecorder] Audio session setup completed")
        } catch {
            print("[SwiftScribeRecorder] Audio session setup failed: \(error)")
            throw error
        }
        
        print("[SwiftScribeRecorder] Audio session set up successfully")
        
        // Create audio stream and process it
        do {
            let audioStreamSequence = try await audioStream()
            for await audioData in audioStreamSequence {
                // Notify delegate of audio buffer
                delegate?.recorder(self, didProcessAudioBuffer: audioData.buffer)
            }
        } catch {
            print("[SwiftScribeRecorder] Audio streaming failed: \(error)")
            throw error
        }
    }
    
    func stopRecording() async throws {
        print("[SwiftScribeRecorder] Stopping recording session")
        
        // Stop the recording engine if it's running
        if recordingEngine.isRunning {
            recordingEngine.stop()
            print("[SwiftScribeRecorder] Recording engine stopped")
        }
        
        // Remove tap safely
        recordingEngine.inputNode.removeTap(onBus: 0)
        
        // Clean up continuation
        outputContinuation?.finish()
        outputContinuation = nil
        print("[SwiftScribeRecorder] Audio stream continuation finished")
        
        print("[SwiftScribeRecorder] Recording stopped successfully")
    }
    
    func pauseRecording() {
        print("[SwiftScribeRecorder] Pausing recording")
        recordingEngine.pause()
    }
    
    func resumeRecording() throws {
        print("[SwiftScribeRecorder] Resuming recording")
        try recordingEngine.start()
    }
    
    // MARK: - Private Methods
    
    #if os(iOS)
    func setUpAudioSession() throws {
        let audioSession = AVAudioSession.sharedInstance()
        try audioSession.setCategory(.playAndRecord, mode: .spokenAudio)
        try audioSession.setActive(true, options: .notifyOthersOnDeactivation)
    }
    #else
    // macOS audio session setup
    func setUpAudioSession() throws {
        print("[SwiftScribeRecorder] Setting up macOS audio session")
        
        // Reset recording engine if needed
        if recordingEngine.isRunning {
            print("[SwiftScribeRecorder] Stopping recording engine for reset")
            recordingEngine.stop()
        }
        recordingEngine.reset()
        
        // Request microphone access
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .authorized:
            print("[SwiftScribeRecorder] Audio access already authorized")
        case .notDetermined:
            print("[SwiftScribeRecorder] Audio access not determined, requesting...")
        // This will be handled by the isAuthorized() check in record()
        case .denied, .restricted:
            print("[SwiftScribeRecorder] Audio access denied or restricted")
            throw SwiftScribeError.permissionDenied
        @unknown default:
            print("[SwiftScribeRecorder] Unknown audio authorization status")
            throw SwiftScribeError.permissionDenied
        }
    }
    #endif
    
    private func isAuthorized() async -> Bool {
        #if os(iOS)
        let status = AVAudioSession.sharedInstance().recordPermission
        return status == .granted
        #else
        let status = AVCaptureDevice.authorizationStatus(for: .audio)
        return status == .authorized
        #endif
    }
    
    private func audioStream() async throws -> AsyncStream<AudioData> {
        try setupRecordingEngine()
        
        recordingEngine.inputNode.installTap(
            onBus: 0,
            bufferSize: 4096,
            format: recordingEngine.inputNode.outputFormat(forBus: 0)
        ) { [weak self] (buffer, time) in
            guard let self else { return }
            self.writeBufferToDisk(buffer: buffer)
            // Wrap in AudioData to make it Sendable for Swift 6
            let audioData = AudioData(buffer: buffer, time: time)
            self.outputContinuation?.yield(audioData)
        }
        
        recordingEngine.prepare()
        try recordingEngine.start()
        print("[SwiftScribeRecorder] Recording engine started successfully")
        
        return AsyncStream(AudioData.self, bufferingPolicy: .unbounded) { continuation in
            self.outputContinuation = continuation
        }
    }
    
    private func setupRecordingEngine() throws {
        print("[SwiftScribeRecorder] Setting up recording engine")
        
        // Stop and reset if already running
        if recordingEngine.isRunning {
            print("[SwiftScribeRecorder] Stopping existing recording engine")
            recordingEngine.stop()
        }
        
        // Remove any existing taps first
        recordingEngine.inputNode.removeTap(onBus: 0)
        
        // Reset the engine to clean state
        recordingEngine.reset()
        
        let inputFormat = recordingEngine.inputNode.outputFormat(forBus: 0)
        print("[SwiftScribeRecorder] Input format: \(inputFormat)")
        
        // Create audio file for writing
        let inputSettings = inputFormat.settings
        do {
            self.audioFile = try AVAudioFile(forWriting: url, settings: inputSettings)
            print("[SwiftScribeRecorder] Audio file created successfully at: \(url)")
        } catch {
            print("[SwiftScribeRecorder] Failed to create audio file: \(error)")
            throw error
        }
    }
    
    private func writeBufferToDisk(buffer: AVAudioPCMBuffer) {
        do {
            try audioFile?.write(from: buffer)
        } catch {
            print("[SwiftScribeRecorder] File writing error: \(error)")
        }
    }
    
    func playRecording() async {
        guard let audioFile = audioFile else {
            return
        }
        
        // Stop any existing playback
        await stopPlaying()
        
        // Setup playback engine
        let playbackEngine = AVAudioEngine()
        playerNode = AVAudioPlayerNode()
        guard let playerNode = playerNode else {
            return
        }
        
        playbackEngine.attach(playerNode)
        playbackEngine.connect(
            playerNode,
            to: playbackEngine.outputNode,
            format: audioFile.processingFormat
        )
        
        playerNode.scheduleFile(
            audioFile,
            at: nil,
            completionCallbackType: .dataPlayedBack
        ) { _ in
            // Playback completed
        }
        
        do {
            try playbackEngine.start()
            playerNode.play()
        } catch {
            print("[SwiftScribeRecorder] Error starting playback engine: \(error.localizedDescription)")
        }
    }
    
    func stopPlaying() async {
        // Stop the player node
        playerNode?.stop()
        
        // Clean up the player node
        if let playerNode = playerNode {
            // Note: In a real implementation, you'd need to track the playback engine
            // For now, we'll just stop the player node
            self.playerNode = nil
        }
    }
}

// MARK: - AudioData Helper

struct AudioData: Sendable {
    let buffer: AVAudioPCMBuffer
    let time: AVAudioTime
    
    init(buffer: AVAudioPCMBuffer, time: AVAudioTime) {
        self.buffer = buffer
        self.time = time
    }
}
