import Foundation

// MARK: - Protocols

protocol AIInsightQueueDelegate: AnyObject {
    func aiInsightQueue(_ queue: AIInsightQueue, didGenerateInsight insight: SwiftScribeAIInsight)
    func aiInsightQueue(_ queue: AIInsightQueue, didEncounterError error: Error, forSentence sentence: String)
}

// MARK: - AIInsightQueue

class AIInsightQueue {
    
    // MARK: - Properties
    
    weak var delegate: AIInsightQueueDelegate?
    
    private var sentenceQueue: [String] = []
    private var isProcessing: Bool = false
    private let queue = DispatchQueue(label: "com.arya.aiInsightQueue", qos: .userInitiated)
    
    // MARK: - Public Methods
    
    func addSentence(_ sentence: String) {
        queue.async {
            self.sentenceQueue.append(sentence)
            self.processNextSentence()
        }
    }
    
    func flushQueue() {
        queue.async {
            self.sentenceQueue.removeAll()
            self.isProcessing = false
        }
    }
    
    // MARK: - Private Methods
    
    private func processNextSentence() {
        guard !isProcessing, !sentenceQueue.isEmpty else { return }
        
        isProcessing = true
        let sentence = sentenceQueue.removeFirst()
        
        Task {
            do {
                let insight = try await generateInsight(for: sentence)
                await MainActor.run {
                    self.delegate?.aiInsightQueue(self, didGenerateInsight: insight)
                }
            } catch {
                await MainActor.run {
                    self.delegate?.aiInsightQueue(self, didEncounterError: error, forSentence: sentence)
                }
            }
            
            queue.async {
                self.isProcessing = false
                self.processNextSentence() // Process the next one
            }
        }
    }
    
    private func generateInsight(for sentence: String) async throws -> SwiftScribeAIInsight {
        print("[AIInsightQueue] Generating AI insight for: \(sentence)")
        
        // Get API base URL from config
        guard let apiBaseUrl = getApiBaseUrl() else {
            throw NSError(domain: "AIInsightQueue", code: 1, userInfo: [NSLocalizedDescriptionKey: "API base URL not available"])
        }
        
        // Create request
        let url = URL(string: "\(apiBaseUrl)/api/ai")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Arya-iOS-App/1.0.0", forHTTPHeaderField: "User-Agent")
        
           // Get document context (this would be passed from React Native)
           let documentContext = getDocumentContext()
           let profileContext = getProfileContext()
           
           // Create enhanced prompt with both document and profile context
           let combinedContext = "\(documentContext)\n\n\(profileContext)"
           let enhancedPrompt = createEnhancedPrompt(sentence: sentence, context: combinedContext)
        
        // Create request body
        let requestBody: [String: Any] = [
            "prompt": sentence, // Send the original sentence, not the enhanced prompt
            "context": "medical_conversation_with_documents",
            "patientProfile": combinedContext, // Send profile context as patientProfile
            "timestamp": Date().timeIntervalSince1970
        ]
        
        do {
            request.httpBody = try JSONSerialization.data(withJSONObject: requestBody)
            print("[AIInsightQueue] Request body prepared: prompt='\(sentence)', patientProfile='\(combinedContext)'")
        } catch {
            throw NSError(domain: "AIInsightQueue", code: 2, userInfo: [NSLocalizedDescriptionKey: "Failed to serialize request body: \(error.localizedDescription)"])
        }
        
        print("[AIInsightQueue] Making API request to: \(url)")
        
        // Make API request
        let (data, response) = try await URLSession.shared.data(for: request)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw NSError(domain: "AIInsightQueue", code: 3, userInfo: [NSLocalizedDescriptionKey: "Invalid response type"])
        }
        
        print("[AIInsightQueue] API response status: \(httpResponse.statusCode)")
        
        guard httpResponse.statusCode == 200 else {
            let errorMessage = String(data: data, encoding: .utf8) ?? "Unknown error"
            throw NSError(domain: "AIInsightQueue", code: httpResponse.statusCode, userInfo: [NSLocalizedDescriptionKey: "API request failed with status \(httpResponse.statusCode): \(errorMessage)"])
        }
        
        // Parse response
        guard let responseData = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let insightText = responseData["text"] as? String else {
            throw NSError(domain: "AIInsightQueue", code: 4, userInfo: [NSLocalizedDescriptionKey: "Failed to parse API response"])
        }
        
        print("[AIInsightQueue] AI insight generated successfully: \(insightText)")
        
        return SwiftScribeAIInsight(sentence: sentence, insight: insightText, timestamp: Date())
    }
    
    private func getApiBaseUrl() -> String? {
        // Get API base URL from React Native config
        // This should match the URL from app.json extra.apiUrl
        return "https://arya-6-iau9xh1im-nadav-shanun-s-projects.vercel.app"
    }
    
       private func getDocumentContext() -> String {
           // For now, return a placeholder context
           // In a real implementation, this would communicate with React Native to get document context
           return "Patient has uploaded medical documents with information about conditions, medications, and allergies."
       }
       
       private func getProfileContext() -> String {
           // Get the actual profile context from UserDefaults (set by React Native)
           if let profileContext = UserDefaults.standard.string(forKey: "user_profile_context"), !profileContext.isEmpty {
               print("[AIInsightQueue] Using actual profile context from React Native: \(profileContext)")
               return profileContext
           } else {
               print("[AIInsightQueue] No profile context found, using placeholder")
               // Also log all UserDefaults keys to debug
               let allKeys = UserDefaults.standard.dictionaryRepresentation().keys
               print("[AIInsightQueue] Available UserDefaults keys: \(Array(allKeys))")
               return "No patient profile data available. Please complete your health profile for personalized insights."
           }
       }
    
    private func createEnhancedPrompt(sentence: String, context: String) -> String {
        return """
        Context: \(context)
        
        User: \(sentence)
        
        Please respond as a medical assistant with the above context in mind.
        If the user mentions symptoms or conditions that relate to their medical history,
        provide relevant advice based on their documented information.
        Keep responses concise and helpful.
        """
    }
}