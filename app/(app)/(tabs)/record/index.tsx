import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, Platform, Alert } from 'react-native';
import { g } from '@/theme/style-variables';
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

type Message = { id: string; text: string; sentence?: string; timestamp?: Date };
type Speaker = { id: string; name: string; confidence: number };

export default function RecordTab() {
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
  const scrollRef = useRef<ScrollView | null>(null);
  const apiBase = getApiBaseUrl();
  
  // Debug logging
  const pushDebug = (line: string) => {
    try {
      setDebugLines((prev) => [...prev.slice(-80), `${new Date().toISOString().slice(11,19)} ${line}`]);
    } catch {}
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
      const permissions = await SwiftScribeManager.checkPermissions();
      setIsSwiftScribeAvailable(permissions.allGranted);
      pushDebug(`[SwiftScribe] Available: ${permissions.allGranted}`);
    } catch (error) {
      pushDebug(`[SwiftScribe] Not available: ${error}`);
      setIsSwiftScribeAvailable(false);
    }
  };

  // Auto-scroll to keep last messages visible
  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages]);

  const mergedLastSentence = useMemo(() => {
    // For SwiftScribe, we show the current live transcript or the last finalized sentence
    if (liveTranscript.trim()) {
      return liveTranscript.trim();
    }
    return transcript.length ? transcript[transcript.length - 1] : '';
  }, [transcript, liveTranscript]);

  // MARK: - SwiftScribe Recording Functions

  const startSwiftScribeRecording = async () => {
    try {
      pushDebug('[SwiftScribe] Starting recording...');
      await SwiftScribeManager.startTranscription();
      pushDebug('[SwiftScribe] Recording started successfully');
    } catch (error) {
      pushDebug(`[SwiftScribe] Error starting recording: ${error}`);
      throw error;
    }
  };

  const stopSwiftScribeRecording = async () => {
    try {
      pushDebug('[SwiftScribe] Stopping recording...');
      await SwiftScribeManager.stopTranscription();
      pushDebug('[SwiftScribe] Recording stopped successfully');
          } catch (error) {
      pushDebug(`[SwiftScribe] Error stopping recording: ${error}`);
      throw error;
    }
  };

  // Old AI processing function removed - now handled by SwiftScribe

  // Old uploadChunk function removed - now handled by SwiftScribe

  const onMicToggle = async () => {
    if (state === 'idle') {
      await onMicDown();
    } else if (state === 'listening') {
      await onMicUp();
    }
  };

  const lastSentence = mergedLastSentence;

  function pushDebug(line: string) {
    try {
      setDebugLines((prev) => [...prev.slice(-80), `${new Date().toISOString().slice(11,19)} ${line}`]);
    } catch {}
  }

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Visit Recorder" />
      </View>

      {/* Transcript peek (last sentence) */}
      <Pressable onPress={() => setShowTranscript(true)} style={{ paddingHorizontal: 16 }}>
        <View style={{ backgroundColor: g.white, borderRadius: 12, padding: 12, ...g.cardShadow }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Text style={[g.bodySmall, { color: g.neutral500 }]}>Transcript (last sentence)</Text>
            {currentSpeaker && (
              <View style={{ backgroundColor: g.primaryBlue + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                <Text style={[g.bodySmall, { color: g.primaryBlue, fontSize: 11 }]}>
                  {currentSpeaker.name} ({Math.round(currentSpeaker.confidence * 100)}%)
                </Text>
              </View>
            )}
          </View>
          <Text style={[g.bodyMedium, { color: g.neutral800 }]} numberOfLines={2}>
            {lastSentence || '—'}
          </Text>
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
          onPress={() => {
            if (transcript.length > 0 || messages.length > 0) {
              Alert.alert('Save Visit', 'Visit transcript and insights saved!');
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
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 190, maxHeight: 220, backgroundColor: g.white, borderRadius: 10, padding: 10, ...g.cardShadow }}>
          <Text style={[g.bodySmall, { color: g.neutral700 }]}>State: {state} | SwiftScribe: {isSwiftScribeAvailable ? 'Available' : 'Not Available'}</Text>
          <Text style={[g.bodySmall, { color: g.neutral700 }]}>Speakers: {speakers.length} | Current: {currentSpeaker?.name || 'None'}</Text>
          <ScrollView style={{ marginTop: 6 }}>
            {debugLines.slice().reverse().map((l, i) => (
              <Text key={i} style={[g.bodySmall, { color: g.neutral600 }]}>{l}</Text>
            ))}
          </ScrollView>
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
  );
}


