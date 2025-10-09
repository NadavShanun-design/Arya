import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Audio } from 'expo-av';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { useTheme } from '@/providers/ThemeProvider';
import { getApiBaseUrl } from '@/lib/config';

export default function LocalTestTranscriptionScreen() {
  const { colors: g } = useTheme();
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const [serverBaseUrl] = useState<string>(() => getApiBaseUrl());
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [statusLines, setStatusLines] = useState<string[]>([]);

  const push = useCallback((line: string) => {
    setStatusLines((prev) => [...prev.slice(-80), `${new Date().toISOString().slice(11, 19)} ${line}`]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
      } catch (e) {
        push(`Audio init failed: ${e}`);
      }
    })();
  }, [push]);

  const startRecording = useCallback(async () => {
    try {
      setTranscript('');
      push('Starting recording...');
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      push('Recording started');
    } catch (e) {
      push(`Failed to start recording: ${e}`);
      Alert.alert('Recording error', String(e));
    }
  }, [push]);

  const stopAndUpload = useCallback(async () => {
    const recording = recordingRef.current;
    if (!recording) return;
    try {
      push('Stopping recording...');
      await recording.stopAndUnloadAsync();
      setIsRecording(false);
      const uri = recording.getURI();
      recordingRef.current = null;
      if (!uri) {
        push('No file URI produced');
        Alert.alert('No file', 'Recording did not produce a file.');
        return;
      }
      push(`Recorded file: ${uri}`);
      setIsUploading(true);

      // Upload to local test server: expects field name 'audio'
      const form = new FormData();
      form.append('audio', {
        uri,
        name: 'recording.m4a',
        type: 'audio/m4a',
      } as any);

      const endpoint = `${serverBaseUrl}/transcribe`;
      push(`Uploading to ${endpoint} ...`);
      const res = await fetch(endpoint, {
        method: 'POST',
        body: form,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`HTTP ${res.status}: ${txt}`);
      }
      const data = await res.json();
      // test/server returns { transcript: string }
      const text = data?.transcript ?? data?.text ?? '';
      setTranscript(text || '');
      push('Upload complete');
    } catch (e) {
      push(`Upload failed: ${e}`);
      Alert.alert('Upload failed', String(e));
    } finally {
      setIsUploading(false);
    }
  }, [serverBaseUrl, push]);

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Local Test Transcription" showBackButton={true} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Server</Text>
          <View style={{ backgroundColor: g.white, padding: 12, borderRadius: 12 }}>
            <Text style={[g.bodySmall, { color: g.neutral600 }]}>Base URL</Text>
            <Text style={[g.bodyMedium, { color: g.neutral800 }]}>{serverBaseUrl || '(not set)'}</Text>
            <Text style={[g.bodySmall, { color: g.neutral500, marginTop: 6 }]}>On a physical iPhone, use your Mac's LAN IP (not localhost).</Text>
          </View>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Controls</Text>
          <View style={{ backgroundColor: g.white, padding: 12, borderRadius: 12, gap: 10 }}>
            {!isRecording ? (
              <Pressable onPress={startRecording} style={{ backgroundColor: g.neutral150, padding: 14, borderRadius: 12, alignItems: 'center' }}>
                <Text style={[g.labelMedium, { color: g.neutral700 }]}>Start Recording</Text>
              </Pressable>
            ) : (
              <Pressable onPress={stopAndUpload} style={{ backgroundColor: '#DCFCE7', padding: 14, borderRadius: 12, alignItems: 'center' }}>
                <Text style={[g.labelMedium, { color: g.neutral700 }]}>Stop & Upload</Text>
              </Pressable>
            )}
            {isUploading ? (
              <View style={{ alignItems: 'center', marginTop: 6 }}>
                <ActivityIndicator />
                <Text style={[g.bodySmall, { color: g.neutral600, marginTop: 6 }]}>Uploading...</Text>
              </View>
            ) : null}
          </View>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Transcript</Text>
          <View style={{ backgroundColor: g.white, padding: 12, borderRadius: 12 }}>
            <Text style={[g.bodyMedium, { color: g.neutral800 }]}>{transcript || '—'}</Text>
          </View>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Debug</Text>
          <View style={{ backgroundColor: g.white, padding: 12, borderRadius: 12 }}>
            {statusLines.length === 0 ? (
              <Text style={[g.bodySmall, { color: g.neutral500 }]}>No logs yet</Text>
            ) : (
              statusLines.map((l, i) => (
                <Text key={i} style={[g.bodySmall, { color: g.neutral600 }]}>{l}</Text>
              ))
            )}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}


