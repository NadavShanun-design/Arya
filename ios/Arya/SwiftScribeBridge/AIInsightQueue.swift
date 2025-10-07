import Foundation

protocol AIInsightQueueDelegate: AnyObject {
    func aiQueue(_ queue: AIInsightQueue, didGenerateInsight insight: String, for sentence: String)
    func aiQueue(_ queue: AIInsightQueue, didEncounterError error: Error, for sentence: String)
}

class AIInsightQueue {
    
    // MARK: - Properties
    weak var delegate: AIInsightQueueDelegate?
    
    private var processingQueue: [String] = []
    private var isProcessing = false
    private let maxQueueSize = 10 // Prevent queue from growing too large
    
    // MARK: - Public Methods
    
    func enqueueSentence(_ sentence: String) {
        print("[AIInsightQueue] Enqueueing sentence: \(sentence.prefix(50))...")
        
        // Prevent queue from growing too large
        if processingQueue.count >= maxQueueSize {
            print("[AIInsightQueue] Queue full, dropping oldest sentence")
            processingQueue.removeFirst()
        }
        
        processingQueue.append(sentence)
        processNext()
    }
    
    func clear() {
        print("[AIInsightQueue] Clearing queue")
        processingQueue.removeAll()
        isProcessing = false
    }
    
    // MARK: - Private Methods
    
    private func processNext() {
        guard !isProcessing, !processingQueue.isEmpty else { return }
        
        isProcessing = true
        let sentence = processingQueue.removeFirst()
        
        print("[AIInsightQueue] Processing sentence: \(sentence.prefix(50))...")
        
        Task {
            do {
                let insight = try await generateMedicalInsight(for: sentence)
                
                await MainActor.run {
                    delegate?.aiQueue(self, didGenerateInsight: insight, for: sentence)
                }
                
                print("[AIInsightQueue] Generated insight for sentence: \(sentence.prefix(50))...")
            } catch {
                print("[AIInsightQueue] Error generating insight for sentence '\(sentence)': \(error)")
                
                await MainActor.run {
                    delegate?.aiQueue(self, didEncounterError: error, for: sentence)
                }
            }
            
            isProcessing = false
            processNext() // Process next in queue
        }
    }
    
    private func generateMedicalInsight(for sentence: String) async throws -> String {
        // Simulate AI processing delay
        try await Task.sleep(nanoseconds: 1_000_000_000) // 1 second
        
        // For now, return contextual insights based on keywords
        // In the full implementation, this would use Foundation Models
        
        let insights = generateContextualInsights(for: sentence)
        return insights.randomElement() ?? "This is an important point to discuss with your doctor."
    }
    
    private func generateContextualInsights(for sentence: String) -> [String] {
        let lowercased = sentence.lowercased()
        
        // Medical condition insights
        if lowercased.contains("blood pressure") || lowercased.contains("hypertension") {
            return [
                "📊 Your blood pressure discussion is important. Consider asking about target ranges and monitoring frequency.",
                "💊 Blood pressure management often involves lifestyle changes. Ask about dietary recommendations and exercise guidelines.",
                "⚠️ Blood pressure medications can have side effects. Ask your doctor about what to watch for."
            ]
        }
        
        if lowercased.contains("medication") || lowercased.contains("drug") || lowercased.contains("pill") {
            return [
                "💊 Make sure to ask about medication timing, frequency, and potential side effects.",
                "⚠️ Always inform your doctor about all medications you're taking to avoid interactions.",
                "📝 Consider asking about generic alternatives if cost is a concern."
            ]
        }
        
        if lowercased.contains("pain") || lowercased.contains("ache") {
            return [
                "🩺 Pain assessment is crucial. Ask about pain scales, triggers, and relief methods.",
                "💊 Pain management strategies vary. Ask about both medication and non-medication options.",
                "📊 Consider tracking your pain levels and triggers to share with your doctor."
            ]
        }
        
        if lowercased.contains("test") || lowercased.contains("lab") || lowercased.contains("blood") {
            return [
                "🧪 Lab results can be complex. Ask your doctor to explain what each test means for your health.",
                "📊 Consider asking about normal ranges and what your specific results indicate.",
                "⏰ Ask about follow-up testing schedules and when you should expect results."
            ]
        }
        
        if lowercased.contains("exercise") || lowercased.contains("activity") || lowercased.contains("fitness") {
            return [
                "🏃 Exercise recommendations should be personalized. Ask about safe activities for your condition.",
                "💪 Consider asking about gradual progression and warning signs to watch for.",
                "🎯 Ask about specific exercises that would benefit your health condition."
            ]
        }
        
        if lowercased.contains("diet") || lowercased.contains("food") || lowercased.contains("eating") {
            return [
                "🥗 Dietary changes can significantly impact your health. Ask for specific recommendations.",
                "📊 Consider asking about portion sizes, meal timing, and foods to avoid.",
                "🍎 Ask about working with a nutritionist if dietary changes are complex."
            ]
        }
        
        if lowercased.contains("side effect") || lowercased.contains("adverse") {
            return [
                "⚠️ Side effects should be reported promptly. Ask about what's normal vs. concerning.",
                "📞 Consider asking about when to call the office vs. when to seek emergency care.",
                "💊 Ask about strategies to minimize side effects while maintaining treatment effectiveness."
            ]
        }
        
        if lowercased.contains("appointment") || lowercased.contains("follow-up") {
            return [
                "📅 Follow-up care is important. Ask about the next steps and when to return.",
                "📝 Consider asking what you should monitor between appointments.",
                "📞 Ask about when to call with questions or concerns."
            ]
        }
        
        // Generic insights for any medical conversation
        return [
            "💡 This sounds like an important point. Consider asking for clarification if anything is unclear.",
            "📝 You might want to take notes on this discussion for future reference.",
            "❓ Don't hesitate to ask questions if you need more information.",
            "🔄 Consider asking your doctor to repeat important instructions.",
            "📋 You may want to ask for written materials about this topic.",
            "⏰ Ask about timelines and what to expect in the coming weeks or months.",
            "🏠 Consider asking about home care instructions or modifications.",
            "👥 Ask if family members should be involved in your care plan.",
            "💰 Consider asking about insurance coverage and costs if relevant.",
            "🎯 Ask about specific goals for your treatment plan."
        ]
    }
}
