import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, Platform, Alert } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import MicButton from '@/components/MicButton';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { getApiBaseUrl } from '@/lib/config';
import { BottomNav } from '@/components/BottomNav';
import { AudioLevelMonitor } from '@/voice/audioLevels';
import SwiftScribeManager, { 
  TranscriptionUpdate, 
  SpeakerUpdate, 
  AIInsightUpdate,
  RecordingStateUpdate,
  ErrorUpdate 
} from '@/lib/SwiftScribeManager';
import ErrorPreventionSystem from '@/lib/ErrorPreventionSystem';
import FallbackTranscriptionManager from '@/lib/FallbackTranscriptionManager';
import SwiftScribeLogger from '@/lib/SwiftScribeLogger';
import SwiftScribeDebugger from '@/lib/SwiftScribeDebugger';
import ErrorBoundary from '@/lib/ErrorBoundary';
import { transcriptService } from '@/services/TranscriptService';

type Message = { id: string; text: string; sentence?: string; timestamp?: Date };
type Speaker = { id: string; name: string; confidence: number };

export default function RecordTab() {
  const { colors: g } = useTheme();
  const [state, setState] = useState<'idle' | 'listening' | 'processing'>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [transcript, setTranscript] = useState<string[]>([]);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [audioLevel, setAudioLevel] = useState<number>(0); // For waveform animation
  const [showDebug, setShowDebug] = useState<boolean>(false);
  const [debugLines, setDebugLines] = useState<string[]>([]);
  const [currentPartialSentence, setCurrentPartialSentence] = useState('');
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [currentSpeaker, setCurrentSpeaker] = useState<Speaker | null>(null);
  const [isSwiftScribeAvailable, setIsSwiftScribeAvailable] = useState(false);
  const [fallbackManager] = useState(() => new FallbackTranscriptionManager(getApiBaseUrl()));
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const scrollRef = useRef<ScrollView | null>(null);
  const transcriptScrollRef = useRef<ScrollView | null>(null);
  const apiBase = getApiBaseUrl();
  
  // Debug logging with error reporting
  const pushDebug = (line: string) => {
    try {
      setDebugLines((prev) => [...prev.slice(-80), `${new Date().toISOString().slice(11,19)} ${line}`]);
      
      // Report errors to prevention system
      if (line.includes('ERROR') || line.includes('Error') || line.includes('Failed')) {
        ErrorPreventionSystem.reportError('RecordTab', line, 'medium');
      }
    } catch (error) {
      ErrorPreventionSystem.reportError('RecordTab', `Debug logging failed: ${error}`, 'low');
    }
  };

  // MARK: - SwiftScribe Event Handlers
  
  useEffect(() => {
    pushDebug('[SwiftScribe] Setting up event listeners...');
    
    const handleTranscriptionUpdate = (data: TranscriptionUpdate) => {
      pushDebug(`[SwiftScribe] Transcription update: ${data.text.substring(0, 50)}... (final: ${data.isFinal})`);
      setLiveTranscript(data.text);
      setCurrentPartialSentence(data.text);
    };

    const handleTranscriptionFinal = (data: TranscriptionUpdate) => {
      pushDebug(`[SwiftScribe] Transcription final: ${data.text.substring(0, 50)}...`);
      setTranscript(prev => [...prev, data.text]);
      setLiveTranscript('');
      setCurrentPartialSentence('');
    };

    const handleAIInsight = (data: AIInsightUpdate) => {
      pushDebug(`[SwiftScribe] AI insight: ${data.insight.substring(0, 50)}...`);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        text: data.insight,
        sentence: data.sentence,
        timestamp: new Date(data.timestamp)
      }]);
    };

    const handleSpeakerChange = (data: SpeakerUpdate) => {
      pushDebug(`[SwiftScribe] Speaker change: ${data.speakerName} (${data.confidence})`);
      setCurrentSpeaker({
        id: data.speakerId,
        name: data.speakerName,
        confidence: data.confidence
      });
      
      // Add to speakers list if not already present
      setSpeakers(prev => {
        const existing = prev.find(s => s.id === data.speakerId);
        if (!existing) {
          return [...prev, {
            id: data.speakerId,
            name: data.speakerName,
            confidence: data.confidence
          }];
        }
        return prev;
      });
    };

    const handleRecordingStateChange = (data: RecordingStateUpdate) => {
      pushDebug(`[SwiftScribe] Recording state: ${data.isRecording}`);
      setState(data.isRecording ? 'listening' : 'idle');
    };

    const handleError = (data: ErrorUpdate) => {
      pushDebug(`[SwiftScribe] Error in ${data.component}: ${data.error}`);
      Alert.alert('SwiftScribe Error', `${data.component}: ${data.error}`);
    };

    // Register event listeners
    SwiftScribeManager.on('transcriptionUpdate', handleTranscriptionUpdate);
    SwiftScribeManager.on('transcriptionFinal', handleTranscriptionFinal);
    SwiftScribeManager.on('aiInsight', handleAIInsight);
    SwiftScribeManager.on('speakerChange', handleSpeakerChange);
    SwiftScribeManager.on('recordingStateChange', handleRecordingStateChange);
    SwiftScribeManager.on('error', handleError);

    // Check if SwiftScribe is available
    checkSwiftScribeAvailability();
    
    // Run comprehensive system diagnostics
    SwiftScribeLogger.runSystemDiagnostics();
    
    // Run enhanced debugging
    SwiftScribeDebugger.runFullDiagnostics().then(debugInfo => {
      SwiftScribeLogger.info('RecordTab', 'Full debug info collected:', debugInfo);
      setDebugInfo(debugInfo);
      
      // Test SwiftScribeBridge methods
      SwiftScribeDebugger.testSwiftScribeBridge().then(testResults => {
        SwiftScribeLogger.info('RecordTab', 'SwiftScribeBridge test results:', testResults);
      });
    });

    return () => {
      pushDebug('[SwiftScribe] Cleaning up event listeners...');
      SwiftScribeManager.off('transcriptionUpdate', handleTranscriptionUpdate);
      SwiftScribeManager.off('transcriptionFinal', handleTranscriptionFinal);
      SwiftScribeManager.off('aiInsight', handleAIInsight);
      SwiftScribeManager.off('speakerChange', handleSpeakerChange);
      SwiftScribeManager.off('recordingStateChange', handleRecordingStateChange);
      SwiftScribeManager.off('error', handleError);
    };
  }, []);

  const checkSwiftScribeAvailability = async () => {
    try {
      SwiftScribeLogger.info('RecordTab', 'Checking SwiftScribe availability...');
      const permissions = await SwiftScribeManager.checkPermissions();
      const isAvailable = permissions.allGranted;
      setIsSwiftScribeAvailable(isAvailable);
      
      SwiftScribeLogger.info('RecordTab', `SwiftScribe availability check result: ${isAvailable}`, {
        audioPermission: permissions.audioPermission,
        speechPermission: permissions.speechPermission,
        allGranted: permissions.allGranted
      });
      
      pushDebug(`[SwiftScribe] Available: ${isAvailable}`);
      
      if (!isAvailable) {
        SwiftScribeLogger.warn('RecordTab', 'SwiftScribe not available - will use fallback system', {
          audioPermission: permissions.audioPermission,
          speechPermission: permissions.speechPermission
        });
      }
    } catch (error) {
      SwiftScribeLogger.error('RecordTab', 'Error checking SwiftScribe availability', error);
      pushDebug(`[SwiftScribe] Not available: ${error}`);
      setIsSwiftScribeAvailable(false);
    }
  };

  // Auto-scroll to keep last messages visible
  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages]);

  // Auto-scroll transcript display when live transcript updates
  useEffect(() => {
    if (liveTranscript || transcript.length > 0) {
      const t = setTimeout(() => {
        transcriptScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
      return () => clearTimeout(t);
    }
  }, [liveTranscript, transcript]);

  const mergedLastSentence = useMemo(() => {
    // For SwiftScribe, we show the current live transcript or the last finalized sentence
    if (liveTranscript.trim()) {
      return liveTranscript.trim();
    }
    return transcript.length ? transcript[transcript.length - 1] : '';
  }, [transcript, liveTranscript]);

  // MARK: - SwiftScribe Recording Functions

    const startSwiftScribeRecording = async () => {
      const debugId = Math.random().toString(36).substr(2, 9);
      const startTime = Date.now();
      
      try {
        SwiftScribeLogger.info('RecordTab', `[${debugId}] Starting SwiftScribe recording...`, {
          timestamp: startTime,
          currentState: state,
          isSwiftScribeAvailable
        });
        pushDebug(`[SwiftScribe][${debugId}] Starting recording...`);
        
        SwiftScribeLogger.debug('RecordTab', `[${debugId}] Calling SwiftScribeManager.startTranscription()...`);
        const result = await SwiftScribeManager.startTranscription();
        SwiftScribeLogger.info('RecordTab', `[${debugId}] SwiftScribeManager.startTranscription() returned:`, result);
        
        if (result.success) {
          const duration = Date.now() - startTime;
          pushDebug(`[SwiftScribe][${debugId}] Recording started successfully in ${duration}ms`);
          SwiftScribeLogger.info('RecordTab', `[${debugId}] SwiftScribe recording started successfully`, {
            duration,
            result
          });
          setState('listening');
        } else {
          const errorMsg = result.message || 'Failed to start SwiftScribe recording';
          SwiftScribeLogger.error('RecordTab', `[${debugId}] SwiftScribe start failed`, errorMsg, result);
          throw new Error(errorMsg);
        }
      } catch (error) {
        const duration = Date.now() - startTime;
        const errorMessage = error instanceof Error ? error.message : String(error);
        pushDebug(`[SwiftScribe][${debugId}] Error starting recording after ${duration}ms: ${errorMessage}`);
        SwiftScribeLogger.error('RecordTab', `[${debugId}] SwiftScribe recording start error`, error, {
          duration,
          errorType: error?.constructor?.name,
          errorMessage,
          errorStack: error instanceof Error ? error.stack : undefined,
          currentState: state
        });
        ErrorPreventionSystem.reportError('RecordTab', `SwiftScribe start failed: ${errorMessage}`, 'high', error instanceof Error ? error.stack : undefined);
        throw error;
      }
    };

  const stopSwiftScribeRecording = async () => {
    try {
      SwiftScribeLogger.info('RecordTab', 'Stopping SwiftScribe recording...');
      pushDebug('[SwiftScribe] Stopping recording...');
      
      const result = await SwiftScribeManager.stopTranscription();
      
      if (result.success) {
        pushDebug('[SwiftScribe] Recording stopped successfully');
        SwiftScribeLogger.info('RecordTab', 'SwiftScribe recording stopped successfully');
      } else {
        const errorMsg = result.message || 'Failed to stop SwiftScribe recording';
        SwiftScribeLogger.error('RecordTab', 'SwiftScribe stop failed', errorMsg);
        throw new Error(errorMsg);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      pushDebug(`[SwiftScribe] Error stopping recording: ${errorMessage}`);
      SwiftScribeLogger.error('RecordTab', 'SwiftScribe recording stop error', error);
      ErrorPreventionSystem.reportError('RecordTab', `SwiftScribe stop failed: ${errorMessage}`, 'high', error instanceof Error ? error.stack : undefined);
      throw error;
    }
  };

  // Old AI processing function removed - now handled by SwiftScribe

  // Old uploadChunk function removed - now handled by SwiftScribe

        const onMicDown = async () => {
    // Prevent multiple simultaneous starts
    if (state === 'listening' || state === 'processing') {
      pushDebug('[SwiftScribe] Already recording or processing, ignoring mic down');
              return;
            }

    try {
      pushDebug('[SwiftScribe] Microphone button pressed - starting recording');
      setShowTranscript(false);
      setState('processing'); // Set processing state immediately
      
      if (!isSwiftScribeAvailable) {
        pushDebug('[Fallback] SwiftScribe not available, using fallback system');
        
        // Use fallback system
        const result = await fallbackManager.startTranscription();
        if (result.success) {
          setState('listening');
          pushDebug('[Fallback] Recording started successfully');
        } else {
          setState('idle'); // Reset state on failure
          throw new Error(result.message || 'Fallback recording failed');
        }
        return;
      }
      
      // Start SwiftScribe recording
      await startSwiftScribeRecording();
      pushDebug('[SwiftScribe] Recording started successfully');
    } catch (error) {
      pushDebug(`[Error] Failed to start recording: ${error}`);
      setState('idle'); // Always reset state on error
      ErrorPreventionSystem.reportError('RecordTab', `Recording start failed: ${error}`, 'high');
      Alert.alert('Recording Error', `Failed to start recording: ${error}`);
    }
  };

  const onMicUp = async () => {
    try {
      if (state !== 'listening') {
        pushDebug('[SwiftScribe] No recording active, ignoring mic up');
        return; // ignore if not recording
      }
      
      pushDebug('[SwiftScribe] Microphone button released - stopping recording');
      setState('processing'); // Set processing state while stopping
      
      if (!isSwiftScribeAvailable) {
        // Use fallback system
        const result = await fallbackManager.stopTranscription();
        pushDebug('[Fallback] Recording stopped successfully');
        return;
      }
      
      // Stop SwiftScribe recording
      await stopSwiftScribeRecording();
      pushDebug('[SwiftScribe] Recording stopped successfully');
      
    } catch (error) {
      pushDebug(`[Error] Failed to stop recording: ${error}`);
      ErrorPreventionSystem.reportError('RecordTab', `Recording stop failed: ${error}`, 'high');
      Alert.alert('Recording Error', `Failed to stop recording: ${error}`);
    } finally {
      setState('idle'); // Always reset state
    }
  };

  const onMicToggle = async () => {
    if (state === 'idle') {
      await onMicDown();
    } else if (state === 'listening') {
      await onMicUp();
    }
  };

  const lastSentence = mergedLastSentence;

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        SwiftScribeLogger.critical('RecordTab', 'Error boundary caught error', {
          error: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack,
        });
        ErrorPreventionSystem.reportError('RecordTab', `Error boundary: ${error.message}`, 'critical', error.stack);
      }}
    >
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Visit Recorder" />
      </View>

      {/* Transcript peek (last sentence) with auto-scroll */}
      <Pressable onPress={() => setShowTranscript(true)} style={{ paddingHorizontal: 16 }}>
        <View style={{ backgroundColor: g.white, borderRadius: 12, padding: 12, ...g.cardShadow }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Text style={[g.bodySmall, { color: g.neutral500 }]}>Live Transcript</Text>
            {currentSpeaker && (
              <View style={{ backgroundColor: g.primaryBlue + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                <Text style={[g.bodySmall, { color: g.primaryBlue, fontSize: 11 }]}>
                  {currentSpeaker.name} ({Math.round(currentSpeaker.confidence * 100)}%)
                </Text>
              </View>
            )}
          </View>
          <ScrollView 
            ref={transcriptScrollRef}
            style={{ maxHeight: 60 }}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
          >
            <Text style={[g.bodyMedium, { color: g.neutral800, lineHeight: 22 }]}>
              {lastSentence || '—'}
            </Text>
          </ScrollView>
        </View>
      </Pressable>
      
      {/* Current partial sentence (if any) */}
      {currentPartialSentence && (
        <View style={{ paddingHorizontal: 16, marginTop: 8 }}>
          <View style={{ backgroundColor: g.primaryBlue + '20', borderRadius: 12, padding: 12, borderLeftWidth: 3, borderLeftColor: g.primaryBlue }}>
            <Text style={[g.bodySmall, { color: g.neutral500 }]}>Live transcription...</Text>
            <Text style={[g.bodyMedium, { color: g.primaryBlue, fontStyle: 'italic' }]} numberOfLines={2}>
              {currentPartialSentence}...
            </Text>
          </View>
        </View>
      )}

      {/* AI feed */}
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {messages.slice(-30).map((m) => (
          <View
            key={m.id}
            style={{
              alignSelf: 'flex-start',
              backgroundColor: g.primaryBlue,
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: 16,
              maxWidth: '80%',
              marginVertical: 6,
              ...(g.buttonShadow as any),
            }}
          >
            <Text style={[g.bodyMedium, { color: g.white }]}>{m.text}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Action Bar at bottom */}
      <View style={{ 
        position: 'absolute', 
        left: 0, 
        right: 0, 
        bottom: 100,
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'center',
        paddingHorizontal: 40,
        gap: 40,
        zIndex: 100,
      }}>
        {/* Transcript Button */}
        <Pressable 
          onPress={() => setShowTranscript(true)}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: g.white,
            alignItems: 'center',
            justifyContent: 'center',
            ...g.cardShadow,
          }}
        >
          <Ionicons name="document-text-outline" size={28} color={g.primaryBlue} />
        </Pressable>

        {/* Mic Button */}
        <MicButton state={state} onPress={onMicToggle} size={68} audioLevel={audioLevel} />

        {/* Save Button */}
        <Pressable 
          onPress={async () => {
            if (transcript.length > 0 || messages.length > 0) {
              try {
                // Extract AI insights from messages
                const aiInsights = messages.map(msg => msg.text);
                
                // Calculate duration if we have start time
                const duration = state === 'idle' && transcript.length > 0 ? 
                  (Date.now() - (Date.now() - 60000)) : undefined; // Mock duration for now
                
                // Save to transcript service
                const savedTranscript = await transcriptService.saveConversationTranscript(
                  transcript,
                  aiInsights,
                  duration
                );
                
                if (savedTranscript) {
                  Alert.alert('Visit Saved', 'Visit transcript and insights saved successfully!');
                  // Clear current session
                  setTranscript([]);
                  setMessages([]);
                  setLiveTranscript('');
                  setCurrentPartialSentence('');
                } else {
                  Alert.alert('Save Error', 'Failed to save visit transcript.');
                }
              } catch (error) {
                console.error('Error saving visit:', error);
                Alert.alert('Save Error', 'Failed to save visit transcript.');
              }
            } else {
              Alert.alert('Nothing to Save', 'Start recording to capture a visit.');
            }
          }}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: g.white,
            alignItems: 'center',
            justifyContent: 'center',
            ...g.cardShadow,
          }}
        >
          <Ionicons name="save-outline" size={28} color={g.primaryBlue} />
        </Pressable>
      </View>

      {/* Debug toggle & panel */}
      <View style={{ position: 'absolute', right: 12, top: 48 }}>
        <Pressable onPress={() => setShowDebug((v) => !v)} style={{ backgroundColor: g.white, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, ...g.cardShadow }}>
          <Text style={[g.bodySmall, { color: g.neutral700 }]}>{showDebug ? 'Hide Debug' : 'Show Debug'}</Text>
        </Pressable>
      </View>
      {showDebug ? (
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 190, maxHeight: 280, backgroundColor: g.white, borderRadius: 10, padding: 10, ...g.cardShadow }}>
          <Text style={[g.bodySmall, { color: g.neutral700, fontWeight: 'bold' }]}>🔧 DEBUG PANEL</Text>
          <Text style={[g.bodySmall, { color: g.neutral700 }]}>State: {state} | SwiftScribe: {isSwiftScribeAvailable ? '✅ Available' : '❌ Not Available'}</Text>
          <Text style={[g.bodySmall, { color: g.neutral700 }]}>Speakers: {speakers.length} | Current: {currentSpeaker?.name || 'None'}</Text>
          
        {debugInfo && (
          <>
            <Text style={[g.bodySmall, { color: g.neutral700, marginTop: 4 }]}>📱 Platform: {debugInfo.platform} v{debugInfo.systemInfo?.version}</Text>
            <Text style={[g.bodySmall, { color: g.neutral700 }]}>🔌 Native Modules: {debugInfo.nativeModules.length}</Text>
            <Text style={[g.bodySmall, { color: g.neutral700 }]}>🎤 Audio Perms: {debugInfo.permissions?.granted ? '✅' : '❌'}</Text>
            <Text style={[g.bodySmall, { color: g.neutral700 }]}>🌐 API Status: {debugInfo.apiStatus?.response?.status || 'Unknown'}</Text>
            <Text style={[g.bodySmall, { color: g.neutral700 }]}>🌐 API URL: {debugInfo.apiStatus?.baseUrl || 'Unknown'}</Text>
            <Text style={[g.bodySmall, { color: g.neutral700 }]}>🧪 Bridge Test: {debugInfo.swiftScribeBridgeTestResults ? '✅' : '❌'}</Text>
          </>
        )}
          
          <ScrollView style={{ marginTop: 6, maxHeight: 120 }}>
            {debugLines.slice().reverse().map((l, i) => (
              <Text key={i} style={[g.bodySmall, { color: g.neutral600 }]}>{l}</Text>
            ))}
          </ScrollView>
          
          {/* Debug Export Button */}
          <Pressable 
            onPress={() => {
              const debugInfo = {
                timestamp: new Date().toISOString(),
                swiftScribeLogger: SwiftScribeLogger.exportLogs(),
                errorPrevention: ErrorPreventionSystem.exportDebugInfo(),
                recordTabState: {
                  state,
                  isSwiftScribeAvailable,
                  currentSpeaker,
                  speakers: speakers.length,
                  transcript: transcript.length,
                  messages: messages.length,
                  liveTranscript,
                  debugLines: debugLines.length
                }
              };
              console.log('=== COMPLETE DEBUG EXPORT ===');
              console.log(JSON.stringify(debugInfo, null, 2));
              console.log('=== END DEBUG EXPORT ===');
              pushDebug('Debug info exported to console');
            }}
            style={{ 
              backgroundColor: g.primaryBlue, 
              padding: 8, 
              borderRadius: 6, 
              marginTop: 6,
              alignItems: 'center' 
            }}
          >
            <Text style={[g.bodySmall, { color: g.white, fontWeight: 'bold' }]}>📋 Export Debug Info</Text>
          </Pressable>
          
          {/* Display recent errors from ErrorPreventionSystem */}
          {ErrorPreventionSystem.getErrorHistory().length > 0 && (
            <View style={{ marginTop: 6, borderTopWidth: 1, borderTopColor: g.neutral200, paddingTop: 6 }}>
              <Text style={[g.bodySmall, { color: '#ef4444', fontWeight: 'bold' }]}>🚨 Recent Errors:</Text>
              <ScrollView style={{ maxHeight: 80 }}>
                {ErrorPreventionSystem.getErrorHistory().slice().reverse().map((error, i) => (
                  <Text key={`err-${i}`} style={[g.bodySmall, { color: '#ef4444' }]}>
                    [{new Date(error.timestamp).toLocaleTimeString()}] {error.component}: {error.message}
                  </Text>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      ) : null}

      {/* Transcript modal */}
      <Modal visible={showTranscript} animationType="slide" onRequestClose={() => setShowTranscript(false)}>
        <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <TopBar title="Full Transcript" />
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
            {transcript.map((s, i) => (
              <Text key={i} style={[g.bodyMedium, { color: g.neutral700 }]}>
                {s}
              </Text>
            ))}
          </ScrollView>
          <View style={{ padding: 16 }}>
            <Pressable onPress={() => setShowTranscript(false)} style={{ backgroundColor: g.primaryBlue, padding: 14, borderRadius: 12, alignItems: 'center' }}>
              <Text style={[g.labelMedium, { color: g.white }]}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      
      <BottomNav />
    </View>
    </ErrorBoundary>
  );
}


