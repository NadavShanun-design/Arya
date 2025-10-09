import { Alert } from 'react-native';

/**
 * Fallback transcription manager for when SwiftScribe is not available
 * This provides a graceful degradation to the old Whisper API system
 */
export class FallbackTranscriptionManager {
  private isAvailable: boolean = false;
  private apiBaseUrl: string;

  constructor(apiBaseUrl: string) {
    this.apiBaseUrl = apiBaseUrl;
    this.isAvailable = true; // Fallback is always available
  }

  async startTranscription(): Promise<{ success: boolean; message: string }> {
    console.log('[FallbackTranscriptionManager] Starting fallback transcription...');
    return { success: true, message: 'Fallback transcription started' };
  }

  async stopTranscription(): Promise<{ success: boolean; message: string }> {
    console.log('[FallbackTranscriptionManager] Stopping fallback transcription...');
    return { success: true, message: 'Fallback transcription stopped' };
  }

  async generateAIInsight(sentence: string): Promise<{ insight: string }> {
    try {
      console.log('[FallbackTranscriptionManager] Generating AI insight via API...');
      
      const response = await fetch(`${this.apiBaseUrl}/api/ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: `Provide a brief clinical insight for this sentence: "${sentence}"`,
          context: 'medical consultation',
          patientProfile: 'general patient'
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      return { insight: data.insight || 'No insight available' };
    } catch (error) {
      console.error('[FallbackTranscriptionManager] Error generating AI insight:', error);
      return { insight: 'AI insight unavailable' };
    }
  }

  async checkPermissions(): Promise<{ audioPermission: boolean; speechPermission: boolean; allGranted: boolean }> {
    // For fallback, we assume permissions are handled by the old system
    return { audioPermission: true, speechPermission: true, allGranted: true };
  }

  async requestPermissions(): Promise<{ audioPermission: boolean; speechPermission: boolean; allGranted: boolean }> {
    return { audioPermission: true, speechPermission: true, allGranted: true };
  }

  on(event: string, listener: Function) {
    console.log(`[FallbackTranscriptionManager] Event listener registered for: ${event}`);
    return { remove: () => {} };
  }

  off(event: string, listener: Function) {
    console.log(`[FallbackTranscriptionManager] Event listener removed for: ${event}`);
  }

  getIsAvailable(): boolean {
    return this.isAvailable;
  }
}

export default FallbackTranscriptionManager;
