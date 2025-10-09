import { NativeModules, NativeEventEmitter, EmitterSubscription, Platform } from 'react-native';
import SwiftScribeLogger from './SwiftScribeLogger';

const { SwiftScribeBridge } = NativeModules;

// Check if the native module is available
const isSwiftScribeBridgeAvailable = !!SwiftScribeBridge;

// Create a dummy event emitter if the native module is not available
const dummyEventEmitter = {
  addListener: (eventName: string, listener: Function) => {
    console.warn(`[SwiftScribeManager] NativeEventEmitter not available. Event '${eventName}' will not be emitted.`);
    return { remove: () => {} };
  },
  removeListener: (eventName: string, listener: Function) => {},
  removeAllListeners: (eventName: string) => {},
  listeners: (eventName: string) => [],
  emit: (eventName: string, ...args: any[]) => {},
};

const swiftScribeEmitter = isSwiftScribeBridgeAvailable
  ? new NativeEventEmitter(SwiftScribeBridge)
  : (dummyEventEmitter as any);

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
  private isIOS = Platform.OS === 'ios';
  private isNativeModuleAvailable = isSwiftScribeBridgeAvailable;

  constructor() {
    SwiftScribeLogger.info('SwiftScribeManager', 'Initializing SwiftScribeManager...');
    
    if (!this.isNativeModuleAvailable) {
      SwiftScribeLogger.critical('SwiftScribeManager', 'SwiftScribeBridge native module is not available. All native calls will be no-ops.', {
        platform: Platform.OS,
        nativeModules: Object.keys(NativeModules),
        swiftScribeBridge: SwiftScribeBridge
      });
    } else {
      SwiftScribeLogger.info('SwiftScribeManager', 'SwiftScribeBridge native module is available.', {
        platform: Platform.OS,
        swiftScribeBridge: SwiftScribeBridge,
        methods: Object.getOwnPropertyNames(SwiftScribeBridge)
      });
      this.setupEventListeners();
      // Test the bridge connection
      this.testBridgeConnection();
    }
  }

  // MARK: - Helper Methods

  private async handleUnavailable(methodName: string): Promise<any> {
    SwiftScribeLogger.warn('SwiftScribeManager', `${methodName} called but native module is not available.`);
    return { success: false, message: `Native module not available for ${methodName}` };
  }

  private async testBridgeConnection() {
    if (!this.isNativeModuleAvailable) {
      SwiftScribeLogger.warn('SwiftScribeManager', 'Cannot test bridge connection: Native module not available.');
      return;
    }
    try {
      SwiftScribeLogger.info('SwiftScribeManager', 'Testing bridge connection...');
      const result = await SwiftScribeBridge.testBridge();
      SwiftScribeLogger.info('SwiftScribeManager', 'Native bridge test result:', result);
    } catch (error) {
      SwiftScribeLogger.error('SwiftScribeManager', 'Native bridge test failed:', error);
    }
  }

  // MARK: - Event Management

  private setupEventListeners() {
    console.log('[SwiftScribeManager] Setting up event listeners...');
    
    if (!this.isNativeModuleAvailable) {
      console.log('[SwiftScribeManager] Native module not available, skipping event listener setup');
      return;
    }

    try {
      // Store subscriptions for cleanup
      const subscriptions: EmitterSubscription[] = [];
      
      // Transcription update events (remove duplicate listener)
      subscriptions.push(
        swiftScribeEmitter.addListener('onTranscriptionUpdate', (data: TranscriptionUpdate) => {
          console.log('[SwiftScribeManager] Received transcription update:', data);
          this.emit('transcriptionUpdate', data);
          this.emit('transcriptionFinal', data); // Also emit as final for backward compatibility
        })
      );
      
      // Speaker change events
      subscriptions.push(
        swiftScribeEmitter.addListener('onSpeakerUpdate', (data: SpeakerUpdate) => {
          console.log('[SwiftScribeManager] Received speaker update:', data);
          this.emit('speakerChange', data);
        })
      );
      
      // AI insight events
      subscriptions.push(
        swiftScribeEmitter.addListener('onAIInsightUpdate', (data: AIInsightUpdate) => {
          console.log('[SwiftScribeManager] Received AI insight update:', data);
          this.emit('aiInsight', data);
          this.emit('aiInsightUpdate', data); // Also emit as update for backward compatibility
        })
      );
      
      // Recording state events
      subscriptions.push(
        swiftScribeEmitter.addListener('onRecordingStateChange', (data: RecordingStateUpdate) => {
          console.log('[SwiftScribeManager] Received recording state change:', data);
          this.emit('recordingStateChange', data);
        })
      );
      
      // Error events
      subscriptions.push(
        swiftScribeEmitter.addListener('onError', (data: ErrorUpdate) => {
          console.log('[SwiftScribeManager] Received error event:', data);
          this.emit('error', data);
        })
      );
      
      this.listeners.set('all', subscriptions);
      console.log('[SwiftScribeManager] Event listeners set up successfully');
    } catch (error) {
      console.error('[SwiftScribeManager] Error setting up event listeners:', error);
      SwiftScribeLogger.error('SwiftScribeManager', 'Failed to set up event listeners', error);
    }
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
    const startTime = Date.now();
    const debugId = Math.random().toString(36).substr(2, 9);
    
    SwiftScribeLogger.info('SwiftScribeManager', `[${debugId}] Starting transcription request`, {
      isIOS: this.isIOS,
      isNativeModuleAvailable: this.isNativeModuleAvailable,
      isRecording: this.isRecording,
      timestamp: startTime
    });

    // Load and set profile context before starting transcription
    try {
      const { profileBridge } = await import('./ProfileBridge');
      const profileContext = await profileBridge.loadProfileContext();
      
      if (this.isNativeModuleAvailable) {
        await SwiftScribeBridge.setProfileContext(profileContext);
        SwiftScribeLogger.info('SwiftScribeManager', `[${debugId}] Profile context set for AI insights`);
      }
    } catch (error) {
      SwiftScribeLogger.warn('SwiftScribeManager', `[${debugId}] Failed to load profile context:`, error);
    }

    if (!this.isIOS || !this.isNativeModuleAvailable) {
      SwiftScribeLogger.error('SwiftScribeManager', `[${debugId}] Native module not available`, {
        platform: Platform.OS,
        availableModules: Object.keys(NativeModules)
      });
      return this.handleUnavailable('startTranscription');
    }

    // Add guard to prevent multiple simultaneous starts
    if (this.isRecording) {
      SwiftScribeLogger.warn('SwiftScribeManager', `[${debugId}] Transcription already running, ignoring duplicate start request`);
      return { success: false, message: 'Transcription is already running' };
    }

    // Set recording state immediately to prevent race conditions
    this.isRecording = true;
    SwiftScribeLogger.debug('SwiftScribeManager', `[${debugId}] Set isRecording=true`);

    try {
      SwiftScribeLogger.info('SwiftScribeManager', `[${debugId}] Starting transcription process...`);
      
      // Check permissions first
      SwiftScribeLogger.debug('SwiftScribeManager', `[${debugId}] Checking permissions...`);
      const permissions = await this.checkPermissions();
      SwiftScribeLogger.info('SwiftScribeManager', `[${debugId}] Permissions check result:`, permissions);
      
      if (!permissions.allGranted) {
        SwiftScribeLogger.warn('SwiftScribeManager', `[${debugId}] Permissions not granted, requesting...`);
        const requestedPermissions = await this.requestPermissions();
        SwiftScribeLogger.info('SwiftScribeManager', `[${debugId}] Permission request result:`, requestedPermissions);
        
        if (!requestedPermissions.allGranted) {
          this.isRecording = false; // Reset state on failure
          SwiftScribeLogger.error('SwiftScribeManager', `[${debugId}] Required permissions not granted after request`);
          throw new Error('Required permissions not granted');
        }
      }
      
      SwiftScribeLogger.debug('SwiftScribeManager', `[${debugId}] Calling native startTranscription...`);
      const result = await SwiftScribeBridge.startTranscription();
      
      const duration = Date.now() - startTime;
      SwiftScribeLogger.info('SwiftScribeManager', `[${debugId}] Transcription started successfully`, {
        result,
        duration,
        timestamp: Date.now()
      });
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      SwiftScribeLogger.error('SwiftScribeManager', `[${debugId}] Error starting transcription`, error, {
        duration,
        isRecording: this.isRecording,
        errorType: error?.constructor?.name,
        errorMessage: error?.message,
        errorStack: error?.stack
      });
      
      this.isRecording = false; // Reset state on error
      SwiftScribeLogger.debug('SwiftScribeManager', `[${debugId}] Reset isRecording=false due to error`);
      
      this.emit('error', {
        error: error instanceof Error ? error.message : String(error),
        component: 'SwiftScribeManager',
        timestamp: Date.now(),
        debugId,
        duration
      });
      throw error;
    }
  }

  async stopTranscription(): Promise<SwiftScribeResponse> {
    if (!this.isIOS || !this.isNativeModuleAvailable) {
      return this.handleUnavailable('stopTranscription');
    }

    if (!this.isRecording) {
      console.log('[SwiftScribeManager] No transcription running, ignoring stop request');
      return { success: false, message: 'No transcription is currently running' };
    }

    try {
      console.log('[SwiftScribeManager] Stopping transcription...');
      
      const result = await SwiftScribeBridge.stopTranscription();
      this.isRecording = false; // Always reset state, even if native call fails
      
      console.log('[SwiftScribeManager] Transcription stopped successfully');
      return result;
    } catch (error) {
      console.error('[SwiftScribeManager] Error stopping transcription:', error);
      this.isRecording = false; // Reset state even on error
      this.emit('error', {
        error: error instanceof Error ? error.message : String(error),
        component: 'SwiftScribeManager',
        timestamp: Date.now()
      });
      throw error;
    }
  }

  async generateAIInsight(sentence: string): Promise<SwiftScribeResponse> {
    if (!this.isIOS || !this.isNativeModuleAvailable) {
      return this.handleUnavailable('generateAIInsight');
    }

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
    if (!this.isIOS || !this.isNativeModuleAvailable) {
      return { audioPermission: false, speechPermission: false, allGranted: false };
    }

    try {
      console.log('[SwiftScribeManager] Checking permissions...');
      
      const result = await SwiftScribeBridge.checkPermissions();
      
      console.log('[SwiftScribeManager] Permissions checked:', result);
      
      // Validate the result structure
      if (!result || typeof result !== 'object') {
        console.error('[SwiftScribeManager] Invalid permissions result:', result);
        return { audioPermission: false, speechPermission: false, allGranted: false };
      }
      
      // Ensure all required properties exist
      const validatedResult = {
        audioPermission: Boolean(result.audioPermission),
        speechPermission: Boolean(result.speechPermission),
        allGranted: Boolean(result.allGranted)
      };
      
      console.log('[SwiftScribeManager] Validated permissions:', validatedResult);
      return validatedResult;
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
    if (!this.isIOS || !this.isNativeModuleAvailable) {
      return { audioPermission: false, speechPermission: false, allGranted: false };
    }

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
    
    try {
      // Remove all event listeners
      this.listeners.forEach((subscriptions) => {
        subscriptions.forEach(subscription => {
          try {
            subscription.remove();
          } catch (error) {
            console.warn('[SwiftScribeManager] Error removing subscription:', error);
          }
        });
      });
      this.listeners.clear();
      this.eventHandlers.clear();
      
      console.log('[SwiftScribeManager] Cleanup completed');
    } catch (error) {
      console.error('[SwiftScribeManager] Error during cleanup:', error);
      SwiftScribeLogger.error('SwiftScribeManager', 'Cleanup failed', error);
    }
  }
}

// Export singleton instance
export default new SwiftScribeManager();
