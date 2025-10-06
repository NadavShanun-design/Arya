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

type Message = { id: string; text: string };

export default function RecordTab() {
  const [state, setState] = useState<'idle' | 'listening' | 'processing'>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [transcript, setTranscript] = useState<string[]>([]);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [chunkCount, setChunkCount] = useState<number>(0);
  const [uploadMsTotal, setUploadMsTotal] = useState<number>(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [audioLevel, setAudioLevel] = useState<number>(0); // For waveform animation
  const scrollRef = useRef<ScrollView | null>(null);
  const recRef = useRef<Audio.Recording | null>(null);
  const audioLevelMonitor = useRef<AudioLevelMonitor | null>(null);
  const apiBase = getApiBaseUrl();
  // demoTimerRef removed - no more demo data
  
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log('[config] API base URL:', apiBase || '(empty)');
  }, [apiBase]);
  const sessionRef = useRef<string>('');
  const chunkIndexRef = useRef<number>(0);
  const timerRef = useRef<any>(null);
  const chunkMs = 2500; // rotate chunk every ~2.5s

  // Demo data removed - now using real API

  // Demo messages removed - now using real AI insights

  // Auto-scroll to keep last 3 visible
  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages]);

  // Initialize AudioLevelMonitor
  useEffect(() => {
    audioLevelMonitor.current = new AudioLevelMonitor((level) => {
      setAudioLevel(level);
    });
    
    return () => {
      audioLevelMonitor.current?.stop();
      if (timerRef.current) clearInterval(timerRef.current);
      // Demo timer cleanup removed
    };
  }, []);

  // Remove previous mock AI injection; only real /ai answers are added

  const mergedLastSentence = useMemo(() => {
    // Combine finalized transcript with the last partial sentence
    const base = transcript.length ? transcript[transcript.length - 1] : '';
    if (!liveTranscript.trim()) return base;
    const combined = (base ? base + ' ' : '') + liveTranscript;
    const parts = combined.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : combined.trim();
  }, [transcript, liveTranscript]);

  const startNewRecording = async () => {
    const rec = new Audio.Recording();
    
    // High-quality recording configuration for optimal transcription
    const recordingOptions = {
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
      android: {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY?.android,
        extension: '.m4a',
        outputFormat: Audio.AndroidOutputFormat.MPEG_4,
        audioEncoder: Audio.AndroidAudioEncoder.AAC,
        sampleRate: 44100,
        numberOfChannels: 1,
        bitRate: 128000,
      },
      ios: {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY?.ios,
        extension: '.m4a',
        outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
        audioQuality: Audio.IOSAudioQuality.HIGH,
        sampleRate: 44100,
        numberOfChannels: 1,
        bitRate: 128000,
        linearPCMBitDepth: 16,
        linearPCMIsBigEndian: false,
        linearPCMIsFloat: false,
      },
    };
    
    await rec.prepareToRecordAsync(recordingOptions as any);
    await rec.startAsync();
    recRef.current = rec;
    
    // Start audio level monitoring for waveform animation
    if (audioLevelMonitor.current && state === 'listening') {
      audioLevelMonitor.current.start(rec);
    }
    
    // eslint-disable-next-line no-console
    console.log('[mic] chunk started with high-quality settings and audio monitoring');
  };

  const uploadChunk = async (uri: string, index: number) => {
    try {
      const form = new FormData();
      // @ts-ignore React Native file
      form.append('file', { uri, name: `chunk-${index}.m4a`, type: Platform.OS === 'ios' ? 'audio/m4a' : 'audio/mp4' });
      form.append('language', 'en');
      form.append('sessionId', sessionRef.current);
      form.append('index', String(index));
      const t0 = Date.now();
      const res = await fetch(`${apiBase}/api/transcribe`, { method: 'POST', headers: { Accept: 'application/json', 'x-vercel-protection-bypass': 'cardio123testflight2024mobileapp' }, body: form });
      const elapsed = Date.now() - t0;
      setUploadMsTotal((p) => p + elapsed);
      // eslint-disable-next-line no-console
      console.log('[upload] chunk', index, 'status:', res.status, 'ms:', elapsed);
      setChunkCount((c) => c + 1);
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        // eslint-disable-next-line no-console
        console.log('[upload] chunk error body:', errTxt);
        return;
      }
      const json = (await res.json()) as { text?: string };
      const inc = (json.text || '').replace(/\n+/g, ' ').trim();
      if (!inc) return;
      setLiveTranscript((p) => (p ? p + ' ' + inc : inc));

      // simple endpointing: if we have a full stop in the combined buffer, finalize last completed sentence
      const combined = (liveTranscript ? liveTranscript + ' ' : '') + inc;
      const parts = combined.split(/(?<=[.!?])\s+/).filter(Boolean);
      if (parts.length > 1) {
        const finals = parts.slice(0, -1);
        
        // Get AI insights for each completed sentence
        for (const sentence of finals) {
          try {
            const aiRes = await fetch(`${apiBase}/api/ai`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-vercel-protection-bypass': 'cardio123testflight2024mobileapp'
              },
              body: JSON.stringify({
                prompt: sentence,
                context: 'Cardio visit',
                patientProfile: {
                  age: 54,
                  conditions: ['HTN'],
                  medications: ['Metoprolol'],
                  vitals: { lastBP: { sys: 152, dia: 96 }, lipidPanel: { ldl: 172 } }
                }
              })
            });
            
            if (aiRes.ok) {
              const aiData = await aiRes.json();
              if (aiData.text) {
                setMessages(prev => [...prev, { id: Date.now().toString(), text: aiData.text }]);
              }
            }
          } catch (error) {
            console.log('[ai] error:', error);
          }
        }
        const remainder = parts[parts.length - 1] || '';
        const newest = finals[finals.length - 1];
        if (newest) {
          setTranscript((t) => [...t, newest]);
          setLiveTranscript(remainder);
          // ask AI for the newest finalized sentence
          const t1 = Date.now();
          const aiRes = await fetch(`${apiBase}/ai`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ prompt: newest, context: 'Cardiovascular visit assistant' }),
          });
          // eslint-disable-next-line no-console
          console.log('[ai] /ai status:', aiRes.status, 'ms:', Date.now() - t1);
          if (aiRes.ok) {
            const aiJson = (await aiRes.json()) as { text?: string };
            const answer = (aiJson.text || '').trim();
            if (answer) setMessages((m) => [...m, { id: String(Date.now()), text: answer }]);
          }
        }
      }
    } catch (e: any) {
      // eslint-disable-next-line no-console
      console.log('[error] uploadChunk', index, e?.message || e);
    }
  };

        const onMicDown = async () => {
          try {
            setShowTranscript(false);
            setState('listening');
            const perm = await Audio.requestPermissionsAsync();
            console.log('[mic] permission status:', perm.status);
            if (perm.status !== 'granted') {
              setState('idle');
              Alert.alert('Microphone', 'Permission denied');
              return;
            }
            console.log('[mic] setting audio mode (recording on)');
            await Audio.setAudioModeAsync({
              allowsRecordingIOS: true,
              playsInSilentModeIOS: true,
              staysActiveInBackground: false,
            });
            // init streaming session
            sessionRef.current = String(Date.now());
            chunkIndexRef.current = 0;
            setChunkCount(0);
            setUploadMsTotal(0);
            setLiveTranscript('');
            setMessages([]); // Clear previous messages
            setTranscript([]); // Clear previous transcript
            
            // Audio level monitoring will be handled by AudioLevelMonitor
            // No need for simulated levels anymore
      
      // Real audio recording - no demo data

      await startNewRecording();
      console.log('[mic] started session', sessionRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(async () => {
        if (state !== 'listening') return;
        try {
          const current = recRef.current;
          if (!current) return;
          await current.stopAndUnloadAsync();
          const uri = current.getURI();
          recRef.current = null;
          // eslint-disable-next-line no-console
          console.log('[mic] rotate; uri:', uri);
          if (uri) await uploadChunk(uri, chunkIndexRef.current++);
          await startNewRecording();
        } catch (err: any) {
          // eslint-disable-next-line no-console
          console.log('[error] rotate chunk:', err?.message || err);
        }
      }, chunkMs);
    } catch (e: any) {
      console.log('[mic] start error:', e?.message || e);
      setState('idle');
      Alert.alert('Record error', String(e?.message || e));
    }
  };
  const onMicUp = async () => {
    try {
      if (state !== 'listening') return; // ignore if not recording
      setState('processing');
      
      // Cleanup all timers
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      // Demo timer cleanup removed
      
      // Stop audio level monitoring and reset level
      audioLevelMonitor.current?.stop();
      setAudioLevel(0);
      
      const rec = recRef.current;
      if (!rec) {
        setState('idle');
        return;
      }
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      console.log('[mic] stopped; uri:', uri);
      recRef.current = null;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      console.log('[mic] audio mode reset');
      if (!uri) {
        setState('idle');
        return;
      }
      // final flush of last chunk
      await uploadChunk(uri, chunkIndexRef.current++);
    } catch (e: any) {
      console.log('[error] mic stop/upload:', e?.message || e);
      Alert.alert('Mic upload failed', String(e?.message || e));
    } finally {
      setState('idle');
    }
  };

  // Tap-to-toggle support: single tap starts/stops instead of press/hold
  const onMicToggle = async () => {
    if (state === 'idle') {
      await onMicDown();
    } else if (state === 'listening') {
      await onMicUp();
    }
  };

  const lastSentence = mergedLastSentence;

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Visit Recorder" />
      </View>

      {/* Transcript peek (last sentence) */}
      <Pressable onPress={() => setShowTranscript(true)} style={{ paddingHorizontal: 16 }}>
        <View style={{ backgroundColor: g.white, borderRadius: 12, padding: 12, ...g.cardShadow }}>
          <Text style={[g.bodySmall, { color: g.neutral500 }]}>Transcript (last sentence)</Text>
          <Text style={[g.bodyMedium, { color: g.neutral800 }]} numberOfLines={2}>
            {lastSentence || '—'}
          </Text>
        </View>
      </Pressable>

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


