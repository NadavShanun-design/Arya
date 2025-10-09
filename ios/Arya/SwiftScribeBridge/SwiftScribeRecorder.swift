import Foundation
import AVFoundation

// MARK: - Protocols

protocol SwiftScribeRecorderDelegate: AnyObject {
    func recorder(_ recorder: SwiftScribeRecorder, didReceiveAudioBuffer buffer: AVAudioPCMBuffer)
    func recorder(_ recorder: SwiftScribeRecorder, didEncounterError error: Error)
}

// MARK: - SwiftScribeRecorder

class SwiftScribeRecorder {
    
    // MARK: - Properties
    
    weak var delegate: SwiftScribeRecorderDelegate?
    
    private var audioEngine: AVAudioEngine?
    private var inputNode: AVAudioInputNode?
    private var isRecording: Bool = false
    private var interruptionObserver: Any?
    private var routeChangeObserver: Any?
    
    // MARK: - Initialization
    
    init() {
        setupAudioEngine()
    }
    
    private func setupAudioEngine() {
        NSLog("[SwiftScribeRecorder] Setting up audio engine...")
        
        audioEngine = AVAudioEngine()
        
        guard let audioEngine = audioEngine else {
            print("[SwiftScribeRecorder] Failed to create audio engine")
            return
        }
        
        inputNode = audioEngine.inputNode
        
        guard inputNode != nil else {
            print("[SwiftScribeRecorder] Failed to get input node")
            return
        }
        
        print("[SwiftScribeRecorder] Audio engine setup complete")

        // Observe interruptions and route changes to keep engine healthy
        let nc = NotificationCenter.default
        interruptionObserver = nc.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
            guard let self = self else { return }
            self.handleInterruption(note)
        }
        routeChangeObserver = nc.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] note in
            guard let self = self else { return }
            self.handleRouteChange(note)
        }
    }

    deinit {
        if let obs = interruptionObserver { NotificationCenter.default.removeObserver(obs) }
        if let obs = routeChangeObserver { NotificationCenter.default.removeObserver(obs) }
    }

    // MARK: - Diagnostics
    private func logSessionState(prefix: String) {
        let s = AVAudioSession.sharedInstance()
        let route = s.currentRoute
        let inputs = route.inputs.map { "\($0.portType.rawValue):\($0.portName)" }.joined(separator: ", ")
        let outputs = route.outputs.map { "\($0.portType.rawValue):\($0.portName)" }.joined(separator: ", ")
        print("[SwiftScribeRecorder] \(prefix) | cat=\(s.category.rawValue) mode=\(s.mode.rawValue) sr=\(s.sampleRate) io=\(s.ioBufferDuration)s otherPlaying=\(s.isOtherAudioPlaying) silenced=\(s.secondaryAudioShouldBeSilencedHint) inputs=[\(inputs)] outputs=[\(outputs)]")
    }

    private func handleInterruption(_ note: Notification) {
        guard let info = note.userInfo,
              let typeValue = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: typeValue) else { return }
        if type == .began {
            print("[SwiftScribeRecorder] Interruption began")
            audioEngine?.pause()
        } else if type == .ended {
            print("[SwiftScribeRecorder] Interruption ended – attempting resume if recording")
            if isRecording {
                Task { try? await self.resumeAfterInterruption() }
            }
        }
    }

    private func handleRouteChange(_ note: Notification) {
        print("[SwiftScribeRecorder] Route changed: \(String(describing: note.userInfo))")
        logSessionState(prefix: "routeChange")
    }

    private func resumeAfterInterruption() async throws {
        guard let engine = audioEngine else { return }
        if !engine.isRunning {
            print("[SwiftScribeRecorder] Resuming engine after interruption…")
            try await startEngineWithRetries(primaryProfile: true)
        }
    }

    // MARK: - Session/Engine helpers
    private func configureSession(primaryProfile: Bool) throws {
        let session = AVAudioSession.sharedInstance()
        print("[SwiftScribeRecorder] Configuring audio session...")
        
        // Use .default mode as per research - this is the correct mode for recording
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
        try session.setActive(true, options: .notifyOthersOnDeactivation)
        
        // Validate the session configuration
        print("[SwiftScribeRecorder] Audio session configured - Category: \(session.category), Mode: \(session.mode)")
        print("[SwiftScribeRecorder] Hardware sample rate: \(session.sampleRate), channels: \(session.inputNumberOfChannels)")
        logSessionState(prefix: primaryProfile ? "session primary" : "session recovery")
    }

    private func installTap(_ inputNode: AVAudioInputNode) throws {
        print("[SwiftScribeRecorder] Installing tap...")
        
        // Use inputFormat(forBus: 0) as per research - this is the correct method
        let inputFormat = inputNode.inputFormat(forBus: 0)
        print("[SwiftScribeRecorder] Using input format: sampleRate=\(inputFormat.sampleRate), channels=\(inputFormat.channelCount)")
        
        // Validate format before using it
        guard inputFormat.sampleRate > 0 && inputFormat.channelCount > 0 else {
            print("[SwiftScribeRecorder] ERROR: Invalid input format - sampleRate: \(inputFormat.sampleRate), channels: \(inputFormat.channelCount)")
            throw SwiftScribeRecorderError.audioEngineFailed
        }
        
        inputNode.installTap(onBus: 0, bufferSize: 4096, format: inputFormat) { [weak self] buffer, _ in
            guard let self = self else { return }
            guard buffer.frameLength > 0 else { return }
            self.delegate?.recorder(self, didReceiveAudioBuffer: buffer)
        }
        print("[SwiftScribeRecorder] Tap installed successfully with format: \(inputFormat)")
    }

    private func startEngineWithRetries(primaryProfile: Bool) async throws {
        guard let engine = audioEngine, let input = inputNode else { 
            print("[SwiftScribeRecorder] ERROR: Audio engine or input node not available")
            throw SwiftScribeRecorderError.audioEngineFailed 
        }
        
        // Check if engine is already running
        if engine.isRunning {
            print("[SwiftScribeRecorder] Engine already running, stopping first...")
            engine.stop()
            engine.reset()
        }
        
        print("[SwiftScribeRecorder] Configuring audio session...")
        // Configure audio session
        try configureSession(primaryProfile: primaryProfile)
        
        print("[SwiftScribeRecorder] Installing audio tap...")
        // Install tap
        try installTap(input)
        
        print("[SwiftScribeRecorder] Preparing audio engine...")
        // Prepare engine before starting
        engine.prepare()
        
        print("[SwiftScribeRecorder] Starting audio engine...")
        // Start engine with immediate error feedback
        do {
            try engine.start()
            print("[SwiftScribeRecorder] Engine started successfully, isRunning=\(engine.isRunning)")
        } catch {
            print("[SwiftScribeRecorder] ERROR: Failed to start engine: \(error)")
            throw error
        }
    }
    
    // MARK: - Public Methods
    
    func startRecording() async throws {
        print("[SwiftScribeRecorder] Starting recording...")
        
        guard let audioEngine = audioEngine, let inputNode = inputNode else {
            throw SwiftScribeRecorderError.audioEngineFailed
        }
        
        guard !isRecording else {
            print("[SwiftScribeRecorder] Already recording")
            return
        }
        
        // Simple approach like the working SwiftScribe implementation
        try await startEngineWithRetries(primaryProfile: true)
        isRecording = true
        print("[SwiftScribeRecorder] Recording started successfully")
    }
    
    func stopRecording() async throws {
        print("[SwiftScribeRecorder] Stopping recording...")
        
        guard let audioEngine = audioEngine else {
            print("[SwiftScribeRecorder] Audio engine not available")
            return
        }
        
        guard let inputNode = inputNode else {
            print("[SwiftScribeRecorder] Input node not available")
            return
        }
        
        guard isRecording else {
            print("[SwiftScribeRecorder] Not currently recording")
            return
        }
        
        // Stop audio engine
        audioEngine.stop()
        
        // Remove tap from input node
        inputNode.removeTap(onBus: 0)
        
        // Deactivate audio session
        do {
            try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        } catch {
            print("[SwiftScribeRecorder] Failed to deactivate audio session: \(error)")
        }
        
        isRecording = false
        print("[SwiftScribeRecorder] Recording stopped successfully")
    }
    
    // MARK: - Permission Methods
    
    func checkPermissions() async -> Bool {
        if #available(iOS 17.0, *) {
            let permission = AVAudioApplication.shared.recordPermission
            return permission == .granted
        } else {
            let permission = AVAudioSession.sharedInstance().recordPermission
            return permission == .granted
        }
    }
    
    func requestPermissions() async -> Bool {
        if #available(iOS 17.0, *) {
            return await withCheckedContinuation { continuation in
                AVAudioApplication.requestRecordPermission { granted in
                    continuation.resume(returning: granted)
                }
            }
        } else {
            return await withCheckedContinuation { continuation in
                AVAudioSession.sharedInstance().requestRecordPermission { granted in
                    continuation.resume(returning: granted)
                }
            }
        }
    }
}

// MARK: - Error Types

enum SwiftScribeRecorderError: Error, LocalizedError {
    case audioEngineFailed
    
    var errorDescription: String? {
        switch self {
        case .audioEngineFailed:
            return "Audio engine failed to start"
        }
    }
}
