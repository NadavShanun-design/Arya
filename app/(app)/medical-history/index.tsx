import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, Alert, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MicButton } from '@/components/MicButton';
import { useVoiceStore } from '@/state/useVoiceStore';

interface MedicalHistoryTranscript {
  id: string;
  title: string;
  content: string;
  timestamp: Date;
  isSelected: boolean;
  type: 'voice' | 'text';
}

export default function MedicalHistoryScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [transcripts, setTranscripts] = useState<MedicalHistoryTranscript[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);
  const [expandedTranscript, setExpandedTranscript] = useState<string | null>(null);

  // Voice store for transcription
  const { 
    isRecording: voiceRecording, 
    transcript, 
    startRecording, 
    stopRecording,
    clearTranscript 
  } = useVoiceStore();

  // Load transcripts on mount
  useEffect(() => {
    loadTranscripts();
  }, []);

  // Handle transcript updates from voice recording
  useEffect(() => {
    if (transcript && transcript.trim().length > 0) {
      // Auto-save transcript when recording stops
      if (!voiceRecording && isRecording) {
        handleSaveTranscript(transcript, 'voice');
        setIsRecording(false);
        clearTranscript();
      }
    }
  }, [transcript, voiceRecording, isRecording]);

  const loadTranscripts = async () => {
    try {
      const stored = await AsyncStorage.getItem('medical_history_transcripts');
      if (stored) {
        const parsedTranscripts = JSON.parse(stored).map((t: any) => ({
          ...t,
          timestamp: new Date(t.timestamp),
        }));
        setTranscripts(parsedTranscripts);
      }
    } catch (error) {
      console.error('Error loading transcripts:', error);
    }
  };

  const saveTranscripts = async (newTranscripts: MedicalHistoryTranscript[]) => {
    try {
      await AsyncStorage.setItem('medical_history_transcripts', JSON.stringify(newTranscripts));
      setTranscripts(newTranscripts);
    } catch (error) {
      console.error('Error saving transcripts:', error);
      Alert.alert('Error', 'Failed to save transcript');
    }
  };

  const handleStartRecording = async () => {
    try {
      await startRecording();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      Alert.alert('Error', 'Failed to start recording');
    }
  };

  const handleStopRecording = async () => {
    try {
      await stopRecording();
      // Transcript will be saved automatically via useEffect
    } catch (error) {
      console.error('Error stopping recording:', error);
      Alert.alert('Error', 'Failed to stop recording');
    }
  };

  const handleSaveTranscript = (content: string, type: 'voice' | 'text') => {
    if (!content.trim()) return;

    const newTranscript: MedicalHistoryTranscript = {
      id: `transcript-${Date.now()}`,
      title: generateTitle(content),
      content: content.trim(),
      timestamp: new Date(),
      isSelected: false,
      type,
    };

    const updatedTranscripts = [newTranscript, ...transcripts];
    saveTranscripts(updatedTranscripts);
    
    // Clear text input if it was text input
    if (type === 'text') {
      setTextInput('');
      setShowTextInput(false);
    }

    // Scroll to top to show new transcript
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  };

  const generateTitle = (content: string): string => {
    // Generate a title from the first few words
    const words = content.split(' ').slice(0, 6);
    return words.join(' ') + (content.split(' ').length > 6 ? '...' : '');
  };

  const toggleTranscriptSelection = (id: string) => {
    const updatedTranscripts = transcripts.map(t => 
      t.id === id ? { ...t, isSelected: !t.isSelected } : t
    );
    saveTranscripts(updatedTranscripts);
  };

  const deleteTranscript = (id: string) => {
    Alert.alert(
      'Delete Transcript',
      'Are you sure you want to delete this transcript?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updatedTranscripts = transcripts.filter(t => t.id !== id);
            saveTranscripts(updatedTranscripts);
          },
        },
      ]
    );
  };

  const toggleTranscriptExpansion = (id: string) => {
    setExpandedTranscript(expandedTranscript === id ? null : id);
  };

  const formatTimestamp = (timestamp: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(timestamp);
  };

  const selectedCount = transcripts.filter(t => t.isSelected).length;

  const TranscriptCard: React.FC<{ transcript: MedicalHistoryTranscript }> = ({ transcript }) => {
    const isExpanded = expandedTranscript === transcript.id;
    const isLongContent = transcript.content.length > 200;

    return (
      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
          <Pressable
            onPress={() => toggleTranscriptSelection(transcript.id)}
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: transcript.isSelected ? g.primaryBlue : g.neutral400,
              backgroundColor: transcript.isSelected ? g.primaryBlue : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
              marginTop: 2,
            }}
          >
            {transcript.isSelected && (
              <Ionicons name="checkmark" size={16} color={g.black} />
            )}
          </Pressable>

          <View style={{ flex: 1 }}>
            <Pressable onPress={() => toggleTranscriptExpansion(transcript.id)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Ionicons 
                  name={transcript.type === 'voice' ? 'mic' : 'create-outline'} 
                  size={16} 
                  color={g.primaryBlue} 
                  style={{ marginRight: 6 }}
                />
                <Text style={[g.titleXSmall, { color: g.neutral700, flex: 1 }]}>
                  {transcript.title}
                </Text>
                <Ionicons 
                  name={isExpanded ? 'chevron-up' : 'chevron-down'} 
                  size={16} 
                  color={g.neutral500} 
                />
              </View>
              
              <Text style={[g.bodySmall, { color: g.neutral500, marginBottom: 8 }]}>
                {formatTimestamp(transcript.timestamp)}
              </Text>

              {isExpanded ? (
                <ScrollView style={{ maxHeight: 200 }}>
                  <Text style={[g.bodyMedium, { color: g.neutral600, lineHeight: 22 }]}>
                    {transcript.content}
                  </Text>
                </ScrollView>
              ) : (
                <Text style={[g.bodyMedium, { color: g.neutral600, lineHeight: 22 }]} numberOfLines={3}>
                  {transcript.content}
                </Text>
              )}
            </Pressable>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
              <Pressable
                onPress={() => deleteTranscript(transcript.id)}
                style={{
                  padding: 8,
                  borderRadius: 16,
                  backgroundColor: g.neutral200,
                }}
              >
                <Ionicons name="trash-outline" size={16} color={g.severityRed} />
              </Pressable>
            </View>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: g.neutral150 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <TopBar title="Medical History" showBackButton={true} />
      </View>

      <ScrollView 
        ref={scrollViewRef}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      >
        {/* Instructions */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="information-circle" size={24} color={g.primaryBlue} style={{ marginRight: 8 }} />
            <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Record Your Medical History</Text>
          </View>
          <Text style={[g.bodyMedium, { color: g.neutral600, lineHeight: 20, marginBottom: 12 }]}>
            Speak or type about your medical history, conditions, medications, symptoms, or any health concerns. 
            Each entry will be saved and can be used to provide better AI insights.
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="checkmark-circle" size={16} color={g.successGreen} style={{ marginRight: 6 }} />
            <Text style={[g.bodySmall, { color: g.neutral600 }]}>
              {selectedCount} transcript{selectedCount !== 1 ? 's' : ''} selected for AI context
            </Text>
          </View>
        </Card>

        {/* Text Input Option */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Add Text Entry</Text>
            <Pressable
              onPress={() => setShowTextInput(!showTextInput)}
              style={{
                backgroundColor: g.primaryBlue,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
              }}
            >
              <Text style={[g.bodySmall, { color: g.black, fontWeight: '500' }]}>
                {showTextInput ? 'Cancel' : 'Type'}
              </Text>
            </Pressable>
          </View>

          {showTextInput && (
            <View>
              <TextInput
                value={textInput}
                onChangeText={setTextInput}
                placeholder="Type your medical history here..."
                multiline
                numberOfLines={4}
                style={{
                  backgroundColor: g.neutral150,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: g.neutral700,
                  textAlignVertical: 'top',
                  marginBottom: 12,
                }}
              />
              <Pressable
                onPress={() => handleSaveTranscript(textInput, 'text')}
                disabled={!textInput.trim()}
                style={{
                  backgroundColor: textInput.trim() ? g.primaryBlue : g.neutral300,
                  padding: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={[g.labelMedium, { 
                  color: textInput.trim() ? g.black : g.neutral500,
                  fontWeight: '500'
                }]}>
                  Save Text Entry
                </Text>
              </Pressable>
            </View>
          )}
        </Card>

        {/* Transcripts List */}
        <View style={{ marginTop: 16 }}>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
            Medical History Entries ({transcripts.length})
          </Text>

          {transcripts.length === 0 ? (
            <Card>
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Ionicons name="document-outline" size={48} color={g.neutral400} />
                <Text style={[g.bodyMedium, { color: g.neutral500, marginTop: 8, textAlign: 'center' }]}>
                  No medical history entries yet.{'\n'}
                  Use the microphone or text input to add your first entry.
                </Text>
              </View>
            </Card>
          ) : (
            transcripts.map((transcript) => (
              <TranscriptCard key={transcript.id} transcript={transcript} />
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom Mic Button */}
      <View style={{
        position: 'absolute',
        bottom: 20,
        left: 0,
        right: 0,
        alignItems: 'center',
      }}>
        <MicButton
          isRecording={isRecording}
          onPress={isRecording ? handleStopRecording : handleStartRecording}
          size={64}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

