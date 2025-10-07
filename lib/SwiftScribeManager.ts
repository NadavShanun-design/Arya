import { NativeModules, NativeEventEmitter, EmitterSubscription } from 'react-native';

const { SwiftScribeBridge } = NativeModules;
const swiftScribeEmitter = new NativeEventEmitter(SwiftScribeBridge);

// Type definitions
export interface TranscriptionUpdate {
  text: string;
  isFinal: boolean;
  timestamp: number;
  speakerId?: string;
  confidence?: number;
}

export interface SpeakerUpdate {
  speakerId: string;
  speakerName: string;
  confidence: number;
  timestamp: number;
}

export interface AIInsightUpdate {
  sentence: string;
  insight: string;
  timestamp: number;
}

export interface RecordingStateUpdate {
  isRecording: boolean;
  timestamp: number;
}

export interface ErrorUpdate {
  error: string;
  component: string;
  timestamp: number;
}

export interface PermissionStatus {
  audioPermission: boolean;
  speechPermission: boolean;
  allGranted: boolean;
}

export interface SwiftScribeResponse {
  success: boolean;
  message?: string;
  data?: any;
}

// Event listener types
type TranscriptionUpdateListener = (data: TranscriptionUpdate) => void;
type TranscriptionFinalListener = (data: TranscriptionUpdate) => void;
type SpeakerChangeListener = (data: SpeakerUpdate) => void;
type AIInsightListener = (data: AIInsightUpdate) => void;
type RecordingStateListener = (data: RecordingStateUpdate) => void;
type ErrorListener = (data: ErrorUpdate) => void;

class SwiftScribeManager {
  private isRecording: boolean = false;
  private listeners: Map<string, EmitterSubscription[]> = new Map();
  private eventHandlers: Map<string, Function[]> = new Map();

  constructor() {
    this.setupEventListeners();
  }

  // MARK: - Event Management

  private setupEventListeners() {
    console.log('[SwiftScribeManager] Setting up event listeners...');
    
    // Store subscriptions for cleanup
    const subscriptions: EmitterSubscription[] = [];
    
    subscriptions.push(
      swiftScribeEmitter.addListener('onTranscriptionUpdate', (data: TranscriptionUpdate) => {
        this.emit('transcriptionUpdate', data);
      })
    );
    
    subscriptions.push(
      swiftScribeEmitter.addListener('onTranscriptionFinal', (data: TranscriptionUpdate) => {
        this.emit('transcriptionFinal', data);
      })
    );
    
    subscriptions.push(
      swiftScribeEmitter.addListener('onSpeakerChange', (data: SpeakerUpdate) => {
        this.emit('speakerChange', data);
      })
    );
    
    subscriptions.push(
      swiftScribeEmitter.addListener('onAIInsight', (data: AIInsightUpdate) => {
        this.emit('aiInsight', data);
      })
    );
    
    subscriptions.push(
      swiftScribeEmitter.addListener('onRecordingStateChange', (data: RecordingStateUpdate) => {
        this.emit('recordingStateChange', data);
      })
    );
    
    subscriptions.push(
      swiftScribeEmitter.addListener('onError', (data: ErrorUpdate) => {
        this.emit('error', data);
      })
    );
    
    this.listeners.set('all', subscriptions);
  }

  // MARK: - Event Subscription

  on(event: 'transcriptionUpdate', listener: TranscriptionUpdateListener): void;
  on(event: 'transcriptionFinal', listener: TranscriptionFinalListener): void;
  on(event: 'speakerChange', listener: SpeakerChangeListener): void;
  on(event: 'aiInsight', listener: AIInsightListener): void;
  on(event: 'recordingStateChange', listener: RecordingStateListener): void;
  on(event: 'error', listener: ErrorListener): void;
  on(event: string, listener: Function): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(listener);
  }

  off(event: string, listener: Function): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(listener);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  // MARK: - Public API

  async startTranscription(): Promise<SwiftScribeResponse> {
    try {
      console.log('[SwiftScribeManager] Starting transcription...');
      
      // Check permissions first
      const permissions = await this.checkPermissions();
      if (!permissions.allGranted) {
        const requestedPermissions = await this.requestPermissions();
        if (!requestedPermissions.allGranted) {
          throw new Error('Required permissions not granted');
        }
      }
      
      const result = await SwiftScribeBridge.startTranscription();
      this.isRecording = true;
      
      console.log('[SwiftScribeManager] Transcription started successfully');
      return result;
    } catch (error) {
      console.error('[SwiftScribeManager] Error starting transcription:', error);
      this.emit('error', {
        error: error instanceof Error ? error.message : String(error),
        component: 'SwiftScribeManager',
        timestamp: Date.now()
      });
      throw error;
    }
  }

  async stopTranscription(): Promise<SwiftScribeResponse> {
    try {
      console.log('[SwiftScribeManager] Stopping transcription...');
      
      const result = await SwiftScribeBridge.stopTranscription();
      this.isRecording = false;
      
      console.log('[SwiftScribeManager] Transcription stopped successfully');
      return result;
    } catch (error) {
      console.error('[SwiftScribeManager] Error stopping transcription:', error);
      this.emit('error', {
        error: error instanceof Error ? error.message : String(error),
        component: 'SwiftScribeManager',
        timestamp: Date.now()
      });
      throw error;
    }
  }

  async generateAIInsight(sentence: string): Promise<SwiftScribeResponse> {
    try {
      console.log('[SwiftScribeManager] Generating AI insight for:', sentence.substring(0, 50) + '...');
      
      const result = await SwiftScribeBridge.generateAIInsight(sentence);
      
      console.log('[SwiftScribeManager] AI insight generated successfully');
      return result;
    } catch (error) {
      console.error('[SwiftScribeManager] Error generating AI insight:', error);
      // Don't throw error for AI failures - they're not critical
      return { success: false, message: error instanceof Error ? error.message : String(error) };
    }
  }

  async checkPermissions(): Promise<PermissionStatus> {
    try {
      console.log('[SwiftScribeManager] Checking permissions...');
      
      const result = await SwiftScribeBridge.checkPermissions();
      
      console.log('[SwiftScribeManager] Permissions checked:', result);
      return result;
    } catch (error) {
      console.error('[SwiftScribeManager] Error checking permissions:', error);
      return {
        audioPermission: false,
        speechPermission: false,
        allGranted: false
      };
    }
  }

  async requestPermissions(): Promise<PermissionStatus> {
    try {
      console.log('[SwiftScribeManager] Requesting permissions...');
      
      const result = await SwiftScribeBridge.requestPermissions();
      
      console.log('[SwiftScribeManager] Permissions requested:', result);
      return result;
    } catch (error) {
      console.error('[SwiftScribeManager] Error requesting permissions:', error);
      return {
        audioPermission: false,
        speechPermission: false,
        allGranted: false
      };
    }
  }

  // MARK: - State Management

  getIsRecording(): boolean {
    return this.isRecording;
  }

  // MARK: - Cleanup

  cleanup(): void {
    console.log('[SwiftScribeManager] Cleaning up...');
    
    // Remove all event listeners
    this.listeners.forEach((subscriptions) => {
      subscriptions.forEach(subscription => subscription.remove());
    });
    this.listeners.clear();
    this.eventHandlers.clear();
    
    console.log('[SwiftScribeManager] Cleanup completed');
  }
}

// Export singleton instance
export default new SwiftScribeManager();
