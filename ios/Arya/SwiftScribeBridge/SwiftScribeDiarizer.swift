import Foundation
import AVFoundation

// MARK: - Protocols

protocol SwiftScribeDiarizerDelegate: AnyObject {
    func diarizer(_ diarizer: SwiftScribeDiarizer, didDetectSpeaker speaker: SwiftScribeSpeaker)
}

// MARK: - SwiftScribeDiarizer

class SwiftScribeDiarizer {
    
    // MARK: - Properties
    
    weak var delegate: SwiftScribeDiarizerDelegate?
    
    private var currentSpeaker: SwiftScribeSpeaker?
    private var speakerCount = 0
    private var lastSpeakerChangeTime: Date
    private let speakerChangeInterval: TimeInterval = 5.0 // Simulate speaker change every 5 seconds
    private var audioLevelThreshold: Float = 0.1 // Threshold to detect speech
    
    // MARK: - Initialization
    
    init() {
        self.lastSpeakerChangeTime = Date()
    }
    
    // MARK: - Public Methods
    
    func processAudioBuffer(_ buffer: AVAudioPCMBuffer) async {
        // Basic audio level check to simulate speech activity
        guard let channelData = buffer.floatChannelData else { return }
        let channelDataValue = channelData.pointee
        let frameLength = buffer.frameLength
        
        var sum: Float = 0.0
        for i in 0..<Int(frameLength) {
            sum += pow(channelDataValue[i], 2)
        }
        let rms = sqrt(sum / Float(frameLength))
        let audioLevel = rms // Use rms as audio level
        
        if audioLevel > audioLevelThreshold {
            // Simulate speaker change based on time or if no speaker is set
            if currentSpeaker == nil || Date().timeIntervalSince(lastSpeakerChangeTime) > speakerChangeInterval {
                speakerCount += 1
                let speakerId = "speaker_\(speakerCount)"
                let speakerName = speakerCount == 1 ? "Doctor" : "Patient"
                
                currentSpeaker = SwiftScribeSpeaker(
                    id: speakerId,
                    name: speakerName,
                    confidence: Double(min(audioLevel * 2, 1.0)) // Fixed type conversion
                )
                
                if let speaker = currentSpeaker {
                    await MainActor.run {
                        delegate?.diarizer(self, didDetectSpeaker: speaker)
                    }
                }
                lastSpeakerChangeTime = Date()
            }
        }
    }
}