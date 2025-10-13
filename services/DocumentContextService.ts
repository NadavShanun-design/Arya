import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  uri: string;
  uploadDate: Date;
  content?: string;
}

interface MedicalContext {
  conditions: string[];
  medications: string[];
  allergies: string[];
  summary: string;
}

class DocumentContextService {
  private readonly DOCUMENTS_KEY = 'uploaded_documents';
  private readonly CONTEXT_KEY = 'document_context';

  // Load all documents from storage
  async loadDocuments(): Promise<Document[]> {
    try {
      const stored = await AsyncStorage.getItem(this.DOCUMENTS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading documents:', error);
      return [];
    }
  }

  // Extract text content from documents
  async extractDocumentContent(document: Document): Promise<string> {
    try {
      // For now, we'll simulate text extraction
      // In a real implementation, you'd use libraries like react-native-pdf or similar
      console.log(`Extracting content from: ${document.name}`);
      
      // Simulate content based on document type
      if (document.type.includes('pdf')) {
        return `PDF Document: ${document.name}\nContains medical information, prescriptions, and test results.`;
      } else if (document.type.includes('text')) {
        return `Text Document: ${document.name}\nContains patient notes and medical history.`;
      } else {
        return `Document: ${document.name}\nContains medical records and health information.`;
      }
    } catch (error) {
      console.error('Error extracting document content:', error);
      return `Document: ${document.name}`;
    }
  }

  // Generate medical context from documents
  async generateMedicalContext(): Promise<MedicalContext> {
    try {
      const documents = await this.loadDocuments();
      
      if (documents.length === 0) {
        return {
          conditions: [],
          medications: [],
          allergies: [],
          summary: 'No medical documents uploaded.'
        };
      }

      // Extract content from all documents
      const contents = await Promise.all(
        documents.map(doc => this.extractDocumentContent(doc))
      );

      // Simple context generation (in a real app, you'd use AI/NLP)
      const allContent = contents.join('\n\n');
      
      // Mock medical information extraction
      const conditions = this.extractMedicalInfo(allContent, ['condition', 'diagnosis', 'disease', 'illness']);
      const medications = this.extractMedicalInfo(allContent, ['medication', 'drug', 'prescription', 'medicine']);
      const allergies = this.extractMedicalInfo(allContent, ['allergy', 'allergic', 'reaction']);

      const context: MedicalContext = {
        conditions,
        medications,
        allergies,
        summary: `Patient has ${documents.length} medical document(s) with information about conditions, medications, and allergies.`
      };

      // Cache the context
      await AsyncStorage.setItem(this.CONTEXT_KEY, JSON.stringify(context));
      
      return context;
    } catch (error) {
      console.error('Error generating medical context:', error);
      return {
        conditions: [],
        medications: [],
        allergies: [],
        summary: 'Error processing medical documents.'
      };
    }
  }

  // Simple keyword extraction (mock implementation)
  private extractMedicalInfo(content: string, keywords: string[]): string[] {
    const found: string[] = [];
    const lowerContent = content.toLowerCase();
    
    keywords.forEach(keyword => {
      if (lowerContent.includes(keyword)) {
        found.push(keyword);
      }
    });

    return found;
  }

  // Get relevant context for a specific conversation topic
  async getRelevantContext(topic: string): Promise<string> {
    try {
      const context = await this.generateMedicalContext();
      
      // Simple relevance matching
      const lowerTopic = topic.toLowerCase();
      
      let relevantInfo: string[] = [];
      
      if (lowerTopic.includes('condition') || lowerTopic.includes('symptom')) {
        relevantInfo.push(`Known conditions: ${context.conditions.join(', ') || 'None documented'}`);
      }
      
      if (lowerTopic.includes('medication') || lowerTopic.includes('drug') || lowerTopic.includes('prescription')) {
        relevantInfo.push(`Current medications: ${context.medications.join(', ') || 'None documented'}`);
      }
      
      if (lowerTopic.includes('allergy') || lowerTopic.includes('reaction')) {
        relevantInfo.push(`Known allergies: ${context.allergies.join(', ') || 'None documented'}`);
      }

      if (relevantInfo.length === 0) {
        relevantInfo.push(context.summary);
      }

      return relevantInfo.join('\n');
    } catch (error) {
      console.error('Error getting relevant context:', error);
      return '';
    }
  }

  // Clear all document context
  async clearContext(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.CONTEXT_KEY);
    } catch (error) {
      console.error('Error clearing context:', error);
    }
  }
}

export const documentContextService = new DocumentContextService();
export type { Document, MedicalContext };

