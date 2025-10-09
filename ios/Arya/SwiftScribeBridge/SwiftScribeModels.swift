import Foundation

// MARK: - Speaker Models

struct SwiftScribeSpeaker {
    let id: String
    let name: String
    let confidence: Double
    let embedding: [Float]
    
    init(id: String, name: String, confidence: Double, embedding: [Float] = []) {
        self.id = id
        self.name = name
        self.confidence = confidence
        self.embedding = embedding
    }
}

struct SwiftScribeDiarizationResult {
    let segments: [SwiftScribeSpeaker]
    let totalSpeakers: Int
}

// MARK: - Transcription Models

struct SwiftScribeTranscriptionResult {
    let text: String
    let isFinal: Bool
    let timestamp: Date
}

// MARK: - AI Models

struct SwiftScribeAIInsight {
    let sentence: String
    let insight: String
    let timestamp: Date
}

// MARK: - React Native Bridge Module Registration
// Note: SwiftScribeBridge class is defined in SwiftScribeBridge.swift

// MARK: - Constants

struct SwiftScribeConstants {
    static let moduleName = "SwiftScribeBridge"
    
    // Event Names
    static let onTranscriptionUpdate = "onTranscriptionUpdate"
    static let onSpeakerUpdate = "onSpeakerUpdate"
    static let onAIInsightUpdate = "onAIInsightUpdate"
    static let onRecordingStateChange = "onRecordingStateChange"
    static let onError = "onError"
}

// MARK: - Codable Extensions

extension SwiftScribeSpeaker: Codable {
    enum CodingKeys: String, CodingKey {
        case id, name, confidence, embedding
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        name = try container.decode(String.self, forKey: .name)
        confidence = try container.decode(Double.self, forKey: .confidence)
        embedding = try container.decodeIfPresent([Float].self, forKey: .embedding) ?? []
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(name, forKey: .name)
        try container.encode(confidence, forKey: .confidence)
        try container.encode(embedding, forKey: .embedding)
    }
}

extension SwiftScribeTranscriptionResult: Codable {
    enum CodingKeys: String, CodingKey {
        case text, isFinal, timestamp
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        text = try container.decode(String.self, forKey: .text)
        isFinal = try container.decode(Bool.self, forKey: .isFinal)
        timestamp = try container.decode(Date.self, forKey: .timestamp)
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(text, forKey: .text)
        try container.encode(isFinal, forKey: .isFinal)
        try container.encode(timestamp, forKey: .timestamp)
    }
}

extension SwiftScribeAIInsight: Codable {
    enum CodingKeys: String, CodingKey {
        case sentence, insight, timestamp
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        sentence = try container.decode(String.self, forKey: .sentence)
        insight = try container.decode(String.self, forKey: .insight)
        timestamp = try container.decode(Date.self, forKey: .timestamp)
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(sentence, forKey: .sentence)
        try container.encode(insight, forKey: .insight)
        try container.encode(timestamp, forKey: .timestamp)
    }
}

extension SwiftScribeDiarizationResult: Codable {
    enum CodingKeys: String, CodingKey {
        case segments, totalSpeakers
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        segments = try container.decode([SwiftScribeSpeaker].self, forKey: .segments)
        totalSpeakers = try container.decode(Int.self, forKey: .totalSpeakers)
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(segments, forKey: .segments)
        try container.encode(totalSpeakers, forKey: .totalSpeakers)
    }
}