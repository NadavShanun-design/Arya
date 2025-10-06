import React, { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, Text, View } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import MicButton from '@/components/MicButton';
import { Waveform } from '@/components/Waveform';
import { Recorder } from '@/voice/recorder';
import { createMockTranscriptionService } from '@/services/transcription';
import { useVisitStore } from '@/state/useVisitStore';
import { Visit, VisitTranscriptItem } from '@/visit/types';
import { useRouter } from 'expo-router';

export default function VisitRecorderScreen() {
  const [consentOpen, setConsentOpen] = useState(true);
  const [consented, setConsented] = useState(false);
  const [recording, setRecording] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [transcript, setTranscript] = useState<VisitTranscriptItem[]>([]);
  const router = useRouter();
  const { log, addVisit } = useVisitStore();
  const recorderRef = useRef<Recorder | null>(null);
  const streamRef = useRef<ReturnType<typeof createMockTranscriptionService> | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' && recording) {
        stop();
        log('Recording paused in background');
      }
    });
    return () => sub.remove();
  }, [recording, log]);

  const start = async () => {
    if (!consented) return;
    setRecording(true);
    setStartedAt(Date.now());
    setTranscript([]);
    if (!recorderRef.current) recorderRef.current = new Recorder();
    const recorder = recorderRef.current;
    const stream = createMockTranscriptionService({
      onPartial: () => {},
      onSentence: async (text) => {
        setTranscript((t) => [...t, { t: Date.now(), speaker: 'unknown', text }]);
      },
      onEnd: () => {},
    });
    streamRef.current = stream;
    stream.startStream();
    await recorder.prepare((frame) => stream.pushAudio(frame));
    await recorder.start();
    log('Visit recording started');
  };

  const stop = async () => {
    setRecording(false);
    recorderRef.current?.stop();
    streamRef.current?.stopStream();
    const visit: Visit = {
      id: String(Date.now()),
      startedAt: startedAt ?? Date.now(),
      endedAt: Date.now(),
      transcript,
      keyMoments: [],
      followUps: [],
      medChanges: [],
      files: [],
    };
    await addVisit(visit);
    log('Visit saved');
    router.push('/(app)/visit-summary');
  };

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Visit Recorder" />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        {!recording ? (
          <Pressable
            onPress={() => (consented ? start() : setConsentOpen(true))}
            style={{ backgroundColor: g.primaryBlue, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 50, ...g.buttonShadow }}
          >
            <Text style={[g.labelMedium, { color: g.white }]}>Start Visit Recording</Text>
          </Pressable>
        ) : (
          <>
            <Waveform isActive={recording} />
            <MicButton state={recording ? 'listening' : 'idle'} />
            <Pressable onPress={stop} style={{ backgroundColor: g.neutral150, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 50 }}>
              <Text style={[g.labelMedium, { color: g.neutral700 }]}>Stop</Text>
            </Pressable>
          </>
        )}
      </View>

      <Modal visible={consentOpen} transparent animationType="fade" onRequestClose={() => setConsentOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setConsentOpen(false)}>
          <View style={{ marginTop: '30%', marginHorizontal: 16, backgroundColor: g.white, borderRadius: 16, padding: 16, gap: 12, ...g.cardShadow }}>
            <Text style={[g.bodyLarge, { color: g.neutral800 }]}>Consent to Record</Text>
            <Text style={[g.bodyMedium, { color: g.neutral600 }]}>Recording may include sensitive health information. Confirm you have consent to record this visit.</Text>
            <Pressable onPress={() => setConsented((v) => !v)} style={{ backgroundColor: g.neutral150, padding: 12, borderRadius: 10 }}>
              <Text style={[g.bodyMedium, { color: g.neutral700 }]}>{consented ? '☑ ' : '☐ '}I have consent to record</Text>
            </Pressable>
            <Pressable disabled={!consented} onPress={() => setConsentOpen(false)} style={{ backgroundColor: consented ? g.primaryBlue : g.neutral300, padding: 12, borderRadius: 10, alignItems: 'center' }}>
              <Text style={[g.labelMedium, { color: g.white }]}>Continue</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}


