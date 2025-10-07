import Foundation
import React

// MARK: - Bridge Response Models

struct SwiftScribeResponse: Codable {
    let success: Bool
    let message: String?
    let data: [String: AnyCodable]?
    
    init(success: Bool, message: String? = nil, data: [String: AnyCodable]? = nil) {
        self.success = success
        self.message = message
        self.data = data
    }
}

struct TranscriptionUpdate: Codable {
    let text: String
    let isFinal: Bool
    let timestamp: TimeInterval
    let speakerId: String?
    let confidence: Double?
}

struct SpeakerUpdate: Codable {
    let speakerId: String
    let speakerName: String
    let confidence: Double
    let timestamp: TimeInterval
}

struct AIInsightUpdate: Codable {
    let sentence: String
    let insight: String
    let timestamp: TimeInterval
}

struct RecordingStateUpdate: Codable {
    let isRecording: Bool
    let timestamp: TimeInterval
}

struct ErrorUpdate: Codable {
    let error: String
    let component: String
    let timestamp: TimeInterval
}

struct PermissionStatus: Codable {
    let audioPermission: Bool
    let speechPermission: Bool
    let allGranted: Bool
}

// MARK: - AnyCodable Helper

struct AnyCodable: Codable {
    let value: Any
    
    init<T>(_ value: T?) {
        self.value = value ?? ()
    }
}

extension AnyCodable {
    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        
        if let bool = try? container.decode(Bool.self) {
            value = bool
        } else if let int = try? container.decode(Int.self) {
            value = int
        } else if let double = try? container.decode(Double.self) {
            value = double
        } else if let string = try? container.decode(String.self) {
            value = string
        } else if let array = try? container.decode([AnyCodable].self) {
            value = array.map { $0.value }
        } else if let dictionary = try? container.decode([String: AnyCodable].self) {
            value = dictionary.mapValues { $0.value }
        } else {
            value = ()
        }
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        
        switch value {
        case let bool as Bool:
            try container.encode(bool)
        case let int as Int:
            try container.encode(int)
        case let double as Double:
            try container.encode(double)
        case let string as String:
            try container.encode(string)
        case let array as [Any]:
            try container.encode(array.map { AnyCodable($0) })
        case let dictionary as [String: Any]:
            try container.encode(dictionary.mapValues { AnyCodable($0) })
        default:
            try container.encodeNil()
        }
    }
}

// MARK: - React Native Bridge Module Registration

@objc(SwiftScribeBridge)
class SwiftScribeBridgeModule: NSObject {
    
    @objc static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    @objc static func moduleName() -> String {
        return "SwiftScribeBridge"
    }
}

// MARK: - Constants

struct SwiftScribeConstants {
    static let moduleName = "SwiftScribeBridge"
    
    // Event names
    static let events = [
        "onTranscriptionStart",
        "onTranscriptionUpdate",
        "onTranscriptionFinal", 
        "onSpeakerChange",
        "onAIInsight",
        "onRecordingStateChange",
        "onError"
    ]
    
    // Error codes
    static let errorCodes = [
        "TRANSCRIPTION_ERROR": "Transcription process failed",
        "PERMISSION_ERROR": "Required permissions not granted",
        "AI_ERROR": "AI insight generation failed",
        "RECORDING_ERROR": "Audio recording failed",
        "INITIALIZATION_ERROR": "Component initialization failed"
    ]
}
