import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View, Text, Pressable, Modal, Linking, Alert, ScrollView } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import MicButton from '@/components/MicButton';
import Waveform from '@/components/Waveform';
import VitalChip from '@/components/VitalChip';
import { requestMicrophonePermission } from '@/lib/permissions';
import { Recorder } from '@/voice/recorder';
import { createMockTranscriptionService } from '@/services/transcription';
import { replyToSentence } from '@/services/ai';
import { useVoiceStore } from '@/state/useVoiceStore';
import { Sentence } from '@/voice/types';
import { getVitalsSince } from '@/wearables';
import { getResources } from '@/ehr/smart';
import { buildPatientContext } from '@/domain/context';
import { useAppStore } from '@/state/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

type UploadedFile = {
  id: string;
  name: string;
  size?: number;
  uri?: string;
  uploadedAt: Date;
};

export default function RecordTab() {
  const [granted, setGranted] = useState(false);
  const [state, setState] = useState<'idle' | 'listening' | 'processing'>('idle');
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const chunks = useVoiceStore((s) => s.chunks);
  const addSentence = useVoiceStore((s) => s.addSentence);
  const addAIReply = useVoiceStore((s) => s.addAIReply);
  const persist = useVoiceStore((s) => s.persist);
  const recorderRef = useRef<Recorder | null>(null);
  const streamRef = useRef<ReturnType<typeof createMockTranscriptionService> | null>(null);
  const setPatientContext = useAppStore((s) => s.setPatientContext);
  const patientContext = useAppStore((s) => s.patientContext);

  useEffect(() => {
    useVoiceStore.getState().load();
  }, []);

  useEffect(() => {
    persist();
  }, [chunks, persist]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        setState('idle');
        recorderRef.current?.stop();
        streamRef.current?.stopStream();
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Build initial patient context from stubs
    (async () => {
      const ehr = await getResources(['Patient', 'Condition', 'MedicationRequest', 'AllergyIntolerance', 'Observation'] as any);
      const wearable = await getVitalsSince(new Date(Date.now() - 7 * 86400000));
      const ctx = buildPatientContext({ ehr, wearable });
      setPatientContext(ctx);
    })();
  }, [setPatientContext]);

  const onPressIn = async () => {
    if (!granted) {
      const ok = await requestMicrophonePermission();
      setGranted(ok);
      if (!ok) return;
    }
    setState('listening');
    // Start mock transcription
    if (!recorderRef.current) recorderRef.current = new Recorder();
    const recorder = recorderRef.current;
    const stream = createMockTranscriptionService({
      onPartial: () => {},
      onSentence: async (text) => {
        const now = Date.now();
        const snt: Sentence = { id: String(now), text, startedAt: now - 1000, endedAt: now };
        addSentence(snt);
        const aiText = await replyToSentence(snt, patientContext);
        addAIReply({ id: String(now + 1), sentenceId: snt.id, text: aiText, createdAt: Date.now() });
      },
      onEnd: () => setState('idle'),
    });
    streamRef.current = stream;
    stream.startStream();
    await recorder.prepare((frame) => stream.pushAudio(frame));
    await recorder.start();
  };

  const onPressOut = () => {
    setState('processing');
    recorderRef.current?.stop();
    streamRef.current?.stopStream();
  };

  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setSelectedFile(File.name);
        
        // Add file to uploaded files list
        const newFile: UploadedFile = {
          id: Date.now().toString(),
          name: File.name,
          size: File.size,
          uri: File.uri,
          uploadedAt: new Date(),
        };
        setUploadedFiles((prev) => [...prev, newFile]);
        
        // Show success message
        Alert.alert('Success', `File "${File.name}" added successfully!`);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to select file');
    }
  };

  const handleRemoveFile = (fileId: string) => {
    Alert.alert(
      'Remove File',
      'Are you sure you want to remove this file?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setUploadedFiles((prev) => prev.filter((f) => f.id !== fileId));
          },
        },
      ]
    );
  };

  const handleOpenDropbox = async () => {
    const dropboxUrl = 'https://www.dropbox.com/home';
    const canOpen = await Linking.canOpenURL(dropboxUrl);
    
    if (canOpen) {
      await Linking.openURL(dropboxUrl);
    } else {
      Alert.alert('Error', 'Cannot open Dropbox link');
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <View
          style={{
            height: 56,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Record</Text>
          <Pressable onPress={() => setUploadModalVisible(true)} hitSlop={8}>
            <Ionicons name="cloud-upload-outline" size={24} color={g.neutral700} />
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {/* Microphone Section */}
        <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 16 }}>
          <MicButton state={state} onPressIn={onPressIn} onPressOut={onPressOut} size={72} />
          {state !== 'idle' ? <Waveform height={40} /> : null}
          {state === 'processing' ? (
            <VitalChip label="Auto-segmenting…" value="" severity="low" />
          ) : null}
        </View>

        {/* Scrollable Content */}
        <ScrollView 
          style={{ flex: 1, marginTop: 20 }} 
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* AI Replies */}
          <View style={{ paddingHorizontal: 16 }}>
            {chunks.slice(-3).map((c) => (
              <View key={c.sentence.id} style={{ marginTop: 6 }}>
                {c.ai.map((m) => (
                  <Text key={m.id} style={[g.bodySmall, { color: g.neutral700 }]}>
                    {m.text}
                  </Text>
                ))}
              </View>
            ))}
          </View>

          {/* Uploaded Files List */}
          {uploadedFiles.length > 0 && (
            <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
              <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
                Uploaded Documents ({uploadedFiles.length})
              </Text>
              {uploadedFiles.map((file) => (
                <View
                  key={file.id}
                  style={{
                    backgroundColor: g.white,
                    borderRadius: 12,
                    padding: 14,
                    marginBottom: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    ...g.cardShadow,
                  }}
                >
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons name="document-text" size={24} color={g.primaryBlue} />
                    <View style={{ flex: 1 }}>
                      <Text style={[g.bodyMedium, { color: g.neutral700 }]} numberOfLines={1}>
                        {file.name}
                      </Text>
                      <Text style={[g.bodySmall, { color: g.neutral500 }]}>
                        {formatFileSize(file.size)} • {file.uploadedAt.toLocaleTimeString()}
                      </Text>
                    </View>
                  </View>
                  <Pressable onPress={() => handleRemoveFile(file.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={20} color={g.severityRed} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>

      {/* Upload Documents Modal */}
      <Modal
        visible={uploadModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUploadModalVisible(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}
          onPress={() => setUploadModalVisible(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: '85%',
              maxWidth: 400,
              backgroundColor: g.white,
              borderRadius: 16,
              padding: 20,
              gap: 16,
              ...g.cardShadow,
            }}
          >
            {/* Header */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Upload Documents</Text>
              <Pressable onPress={() => setUploadModalVisible(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={g.neutral500} />
              </Pressable>
            </View>

            {/* File Selection Button */}
            <Pressable
              onPress={handleSelectFile}
              style={{
                backgroundColor: g.primaryBlue,
                paddingVertical: 14,
                paddingHorizontal: 20,
                borderRadius: 50,
                alignItems: 'center',
                ...g.buttonShadow,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="document-outline" size={20} color={g.white} />
                <Text style={[g.labelMedium, { color: g.white }]}>Select File</Text>
              </View>
            </Pressable>

            {/* Selected File Display */}
            {selectedFile && (
              <View
                style={{
                  backgroundColor: g.neutral150,
                  padding: 12,
                  borderRadius: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Ionicons name="checkmark-circle" size={20} color={g.editGreen} />
                <Text style={[g.bodyMedium, { color: g.neutral700, flex: 1 }]} numberOfLines={1}>
                  {selectedFile}
                </Text>
              </View>
            )}

            {/* Divider */}
            <View style={{ height: 1, backgroundColor: g.neutral150 }} />

            {/* Instructions */}
            <Text style={[g.bodySmall, { color: g.neutral600, textAlign: 'center' }]}>
              Files are stored locally. Click below to manually upload to Dropbox for backup.
            </Text>

            {/* Dropbox Link */}
            <Pressable
              onPress={handleOpenDropbox}
              style={{
                backgroundColor: g.neutral150,
                paddingVertical: 14,
                paddingHorizontal: 20,
                borderRadius: 50,
                alignItems: 'center',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="link-outline" size={20} color={g.secondaryBlue} />
                <Text style={[g.labelMedium, { color: g.secondaryBlue }]}>Open Dropbox</Text>
              </View>
            </Pressable>

            {/* Helper Text */}
            <Text style={[g.bodySmall, { color: g.neutral500, textAlign: 'center', fontStyle: 'italic' }]}>
              https://www.dropbox.com/home
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}