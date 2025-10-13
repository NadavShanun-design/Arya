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
    
    // TestFlight detection
    private var isTestFlightBuild: Bool {
        #if DEBUG
        return false
        #else
        // Check if we're running in TestFlight
        return Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"
        #endif
    }
    
    // MARK: - Initialization
    
    init() {
        setupAudioEngine()
    }
    
    private func setupAudioEngine() {
        NSLog("[SwiftScribeRecorder] Setting up audio engine...")
        
        // Configure audio session FIRST - this is critical for TestFlight builds
        do {
            try configureSession(primaryProfile: true)
            print("[SwiftScribeRecorder] Audio session configured successfully during setup")
        } catch {
            print("[SwiftScribeRecorder] WARNING: Failed to configure audio session during setup: \(error)")
            // Don't throw here - we'll try again later
        }
        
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
        print("[SwiftScribeRecorder] Configuring audio session... (TestFlight: \(isTestFlightBuild))")
        
        // TestFlight-specific timing adjustments
        if isTestFlightBuild {
            print("[SwiftScribeRecorder] TestFlight build detected - applying specific timing")
            Thread.sleep(forTimeInterval: 0.2) // Longer delay for TestFlight
        } else {
            Thread.sleep(forTimeInterval: 0.1) // Standard delay for release builds
        }
        
        // Use .default mode as per research - this is the correct mode for recording
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
        
        // TestFlight-specific session activation
        if isTestFlightBuild {
            print("[SwiftScribeRecorder] TestFlight: Using enhanced session activation")
            // Try multiple activation strategies for TestFlight
            do {
                try session.setActive(false, options: .notifyOthersOnDeactivation)
                Thread.sleep(forTimeInterval: 0.1)
                try session.setActive(true, options: .notifyOthersOnDeactivation)
                print("[SwiftScribeRecorder] TestFlight: Audio session activated successfully")
            } catch {
                print("[SwiftScribeRecorder] TestFlight: Enhanced activation failed, trying standard: \(error)")
                try session.setActive(true, options: .notifyOthersOnDeactivation)
            }
        } else {
            // Standard activation for non-TestFlight builds
            do {
                try session.setActive(true, options: .notifyOthersOnDeactivation)
                print("[SwiftScribeRecorder] Audio session activated successfully")
            } catch {
                print("[SwiftScribeRecorder] WARNING: Failed to activate audio session: \(error)")
                // Try again with different options
                try session.setActive(false, options: .notifyOthersOnDeactivation)
                try session.setActive(true, options: .notifyOthersOnDeactivation)
                print("[SwiftScribeRecorder] Audio session activated on retry")
            }
        }
        
        // Validate the session configuration
        print("[SwiftScribeRecorder] Audio session configured - Category: \(session.category), Mode: \(session.mode)")
        print("[SwiftScribeRecorder] Hardware sample rate: \(session.sampleRate), channels: \(session.inputNumberOfChannels)")
        print("[SwiftScribeRecorder] Session is active: \(!session.isOtherAudioPlaying)")
        logSessionState(prefix: primaryProfile ? "session primary" : "session recovery")
    }

    private func installTap(_ inputNode: AVAudioInputNode) throws {
        print("[SwiftScribeRecorder] Installing tap...")
        
        // Validate that audio session is active before getting input format
        let session = AVAudioSession.sharedInstance()
        guard session.isOtherAudioPlaying == false else {
            print("[SwiftScribeRecorder] WARNING: Other audio is playing, this might cause issues")
            return // Add return to prevent fallthrough
        }
        
        // Use inputFormat(forBus: 0) as per research - this is the correct method
        let inputFormat = inputNode.inputFormat(forBus: 0)
        print("[SwiftScribeRecorder] Using input format: sampleRate=\(inputFormat.sampleRate), channels=\(inputFormat.channelCount)")
        
        // Enhanced format validation
        guard inputFormat.sampleRate > 0 && inputFormat.channelCount > 0 else {
            print("[SwiftScribeRecorder] ERROR: Invalid input format - sampleRate: \(inputFormat.sampleRate), channels: \(inputFormat.channelCount)")
            print("[SwiftScribeRecorder] Audio session state: category=\(session.category), mode=\(session.mode), active=\(!session.isOtherAudioPlaying)")
            throw SwiftScribeRecorderError.audioEngineFailed
        }
        
        // Validate that the format is reasonable (not corrupted)
        guard inputFormat.sampleRate >= 8000 && inputFormat.sampleRate <= 192000 else {
            print("[SwiftScribeRecorder] ERROR: Unreasonable sample rate: \(inputFormat.sampleRate)")
            throw SwiftScribeRecorderError.audioEngineFailed
        }
        
        guard inputFormat.channelCount >= 1 && inputFormat.channelCount <= 2 else {
            print("[SwiftScribeRecorder] ERROR: Unreasonable channel count: \(inputFormat.channelCount)")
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
        // Configure audio session (only if not already configured in setup)
        if !primaryProfile {
            try configureSession(primaryProfile: primaryProfile)
        }
        
        print("[SwiftScribeRecorder] Installing audio tap...")
        // Install tap
        try installTap(input)
        
        print("[SwiftScribeRecorder] Preparing audio engine...")
        // Prepare engine before starting
        engine.prepare()
        
        // TestFlight-specific retry logic
        let maxRetries = isTestFlightBuild ? 5 : 3 // More retries for TestFlight
        let retryDelay: UInt64 = isTestFlightBuild ? 1_000_000_000 : 500_000_000 // 1s vs 0.5s
        var lastError: Error?
        
        print("[SwiftScribeRecorder] Starting audio engine with \(maxRetries) max retries (TestFlight: \(isTestFlightBuild))")
        
        for attempt in 1...maxRetries {
            print("[SwiftScribeRecorder] Starting audio engine (attempt \(attempt)/\(maxRetries))...")
            
            do {
                try engine.start()
                print("[SwiftScribeRecorder] Engine started successfully on attempt \(attempt), isRunning=\(engine.isRunning)")
                
                // Validate that engine is actually running
                if !engine.isRunning {
                    throw SwiftScribeRecorderError.audioEngineFailed
                }
                
                return // Success!
                
            } catch {
                lastError = error
                print("[SwiftScribeRecorder] ERROR: Failed to start engine on attempt \(attempt): \(error)")
                
                if attempt < maxRetries {
                    let delaySeconds = Double(retryDelay) / 1_000_000_000
                    print("[SwiftScribeRecorder] Retrying in \(delaySeconds) seconds...")
                    try await Task.sleep(nanoseconds: retryDelay)
                    
                    // Reset and prepare again
                    engine.stop()
                    engine.reset()
                    engine.prepare()
                    
                    // For TestFlight, reconfigure session on retry
                    if isTestFlightBuild && attempt > 1 {
                        print("[SwiftScribeRecorder] TestFlight: Reconfiguring session on retry")
                        try configureSession(primaryProfile: primaryProfile)
                    }
                }
            }
        }
        
        // All retries failed
        print("[SwiftScribeRecorder] ERROR: Failed to start engine after \(maxRetries) attempts")
        throw lastError ?? SwiftScribeRecorderError.audioEngineFailed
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
