import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ConversationTranscript {
  id: string;
  title: string;
  transcript: string;
  aiInsights: string[];
  timestamp: Date;
  isSelected: boolean;
  duration?: number;
}

class TranscriptService {
  private static instance: TranscriptService;
  private readonly STORAGE_KEY = 'conversation_transcripts';

  static getInstance(): TranscriptService {
    if (!TranscriptService.instance) {
      TranscriptService.instance = new TranscriptService();
    }
    return TranscriptService.instance;
  }

  async saveConversationTranscript(
    transcript: string[],
    aiInsights: string[],
    duration?: number
  ): Promise<ConversationTranscript | null> {
    try {
      if (!transcript || transcript.length === 0) {
        console.log('TranscriptService: No transcript to save');
        return null;
      }

      // Combine transcript into a single string
      const fullTranscript = transcript.join(' ');
      
      // Generate a title from the first few words
      const title = this.generateTitle(fullTranscript);
      
      // Create transcript object
      const conversationTranscript: ConversationTranscript = {
        id: `conversation-${Date.now()}`,
        title,
        transcript: fullTranscript,
        aiInsights: aiInsights || [],
        timestamp: new Date(),
        isSelected: false, // Default to not selected for AI context
        duration,
      };

      // Load existing transcripts
      const existingTranscripts = await this.loadTranscripts();
      
      // Add new transcript at the beginning
      const updatedTranscripts = [conversationTranscript, ...existingTranscripts];
      
      // Save to storage
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedTranscripts));
      
      console.log('TranscriptService: Conversation transcript saved successfully');
      return conversationTranscript;
    } catch (error) {
      console.error('TranscriptService: Error saving conversation transcript:', error);
      return null;
    }
  }

  async loadTranscripts(): Promise<ConversationTranscript[]> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsedTranscripts = JSON.parse(stored).map((t: any) => ({
          ...t,
          timestamp: new Date(t.timestamp),
        }));
        return parsedTranscripts;
      }
      return [];
    } catch (error) {
      console.error('TranscriptService: Error loading transcripts:', error);
      return [];
    }
  }

  async updateTranscriptSelection(transcriptId: string, isSelected: boolean): Promise<boolean> {
    try {
      const transcripts = await this.loadTranscripts();
      const updatedTranscripts = transcripts.map(t => 
        t.id === transcriptId ? { ...t, isSelected } : t
      );
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedTranscripts));
      return true;
    } catch (error) {
      console.error('TranscriptService: Error updating transcript selection:', error);
      return false;
    }
  }

  async deleteTranscript(transcriptId: string): Promise<boolean> {
    try {
      const transcripts = await this.loadTranscripts();
      const updatedTranscripts = transcripts.filter(t => t.id !== transcriptId);
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedTranscripts));
      return true;
    } catch (error) {
      console.error('TranscriptService: Error deleting transcript:', error);
      return false;
    }
  }

  async getSelectedTranscripts(): Promise<ConversationTranscript[]> {
    try {
      const transcripts = await this.loadTranscripts();
      return transcripts.filter(t => t.isSelected);
    } catch (error) {
      console.error('TranscriptService: Error getting selected transcripts:', error);
      return [];
    }
  }

  async getSelectedTranscriptsForAI(): Promise<string> {
    try {
      const selectedTranscripts = await this.getSelectedTranscripts();
      
      if (selectedTranscripts.length === 0) {
        return '';
      }

      let aiContext = `\n\nConversation History (from ${selectedTranscripts.length} selected transcript${selectedTranscripts.length !== 1 ? 's' : ''}):`;
      
      selectedTranscripts.forEach((transcript, index) => {
        aiContext += `\n\nConversation ${index + 1} (${transcript.timestamp.toLocaleDateString()}):`;
        aiContext += `\nPatient/Doctor Conversation: ${transcript.transcript}`;
        
        if (transcript.aiInsights && transcript.aiInsights.length > 0) {
          aiContext += `\nAI Insights from this conversation:`;
          transcript.aiInsights.forEach((insight, insightIndex) => {
            aiContext += `\n- ${insight}`;
          });
        }
      });

      return aiContext;
    } catch (error) {
      console.error('TranscriptService: Error getting transcripts for AI:', error);
      return '';
    }
  }

  private generateTitle(transcript: string): string {
    // Generate a title from the first few words
    const words = transcript.split(' ').slice(0, 6);
    const title = words.join(' ');
    return title + (transcript.split(' ').length > 6 ? '...' : '');
  }

  async clearAllTranscripts(): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      return true;
    } catch (error) {
      console.error('TranscriptService: Error clearing all transcripts:', error);
      return false;
    }
  }

  async getTranscriptCount(): Promise<number> {
    try {
      const transcripts = await this.loadTranscripts();
      return transcripts.length;
    } catch (error) {
      console.error('TranscriptService: Error getting transcript count:', error);
      return 0;
    }
  }

  async getSelectedTranscriptCount(): Promise<number> {
    try {
      const transcripts = await this.loadTranscripts();
      return transcripts.filter(t => t.isSelected).length;
    } catch (error) {
      console.error('TranscriptService: Error getting selected transcript count:', error);
      return 0;
    }
  }
}

export const transcriptService = TranscriptService.getInstance();

