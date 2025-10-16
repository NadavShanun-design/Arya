import React, { useState, useRef } from 'react';
import { View, Text, Modal, Pressable, TextInput, ScrollView, Alert } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import MicButton from '@/components/MicButton';
import { requestMicrophonePermission } from '@/lib/permissions';

type MedicalHistoryItem = {
  id: string;
  text: string;
  addedAt: Date;
};

export default function ProfileIndex() {
  const [open, setOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [inputMode, setInputMode] = useState<'voice' | 'text' | null>(null);
  const [textInput, setTextInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState<MedicalHistoryItem[]>([
    { id: '1', text: 'Diagnosed with hypertension in 2018', addedAt: new Date('2023-01-15') },
    { id: '2', text: 'Family history of heart disease', addedAt: new Date('2023-01-15') },
  ]);
  const [insights, setInsights] = useState<string[]>([
    'Taking blood pressure medication daily',
    'Exercises 3 times per week',
    'Low sodium diet',
  ]);

  const recordingTimeout = useRef<NodeJS.Timeout | null>(null);

  // Simulate voice recording
  const handleStartRecording = async () => {
    const granted = await requestMicrophonePermission();
    if (!granted) {
      Alert.alert('Permission Denied', 'Microphone access is required for voice input');
      return;
    }

    setIsRecording(true);
    
    // Simulate recording for 3 seconds
    recordingTimeout.current = setTimeout(() => {
      handleStopRecording();
    }, 3000);
  };

  const handleStopRecording = () => {
    if (recordingTimeout.current) {
      clearTimeout(recordingTimeout.current);
    }
    setIsRecording(false);
    
    // Simulate transcription
    const mockTranscriptions = [
      'I had chest pain last week after climbing stairs',
      'My father had a heart attack at age 55',
      'I experience shortness of breath during exercise',
      'Recently diagnosed with high cholesterol',
    ];
    
    const randomText = mockTranscriptions[Math.floor(Math.random() * mockTranscriptions.length)];
    addMedicalHistory(randomText);
  };

  const handleTextSubmit = () => {
    if (textInput.trim()) {
      addMedicalHistory(textInput.trim());
      setTextInput('');
    }
  };

  const addMedicalHistory = (text: string) => {
    const newItem: MedicalHistoryItem = {
      id: Date.now().toString(),
      text,
      addedAt: new Date(),
    };
    setMedicalHistory((prev) => [newItem, ...prev]);
    
    // Auto-summarize into insights (mock implementation)
    summarizeToInsights(text);
    
    Alert.alert('Added', 'Medical history entry added successfully');
    setInputMode(null);
  };

  const summarizeToInsights = (text: string) => {
    // Mock AI summarization - in production, this would call an AI service
    const keywords = ['chest pain', 'shortness of breath', 'exercise', 'medication', 'cholesterol', 'family history'];
    
    for (const keyword of keywords) {
      if (text.toLowerCase().includes(keyword)) {
        const insight = `Reported: ${keyword}`;
        if (!insights.includes(insight)) {
          setInsights((prev) => [insight, ...prev]);
        }
        break;
      }
    }
  };

  const handleDeleteHistory = (id: string) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this medical history entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setMedicalHistory((prev) => prev.filter((item) => item.id !== id));
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Profile" />
      </View>
      
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Demographics</Text>
          <View style={{ height: 8 }} />
          <Text style={[g.bodyMedium, { color: g.neutral600 }]}>Name: Jane Doe</Text>
          <Text style={[g.bodyMedium, { color: g.neutral600 }]}>DOB: 1990-01-01</Text>
          <View style={{ height: 8 }} />
          <Pressable onPress={() => setOpen(true)}>
            <Text style={[g.bodyMedium, { color: g.secondaryBlue }]}>Edit</Text>
          </Pressable>
        </Card>

        {/* Medical History Card with Add Button */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Medical History</Text>
            <Pressable onPress={() => setHistoryModalOpen(true)} hitSlop={8}>
              <Ionicons name="add-circle" size={24} color={g.primaryBlue} />
            </Pressable>
          </View>
          <View style={{ height: 12 }} />
          {medicalHistory.slice(0, 3).map((item) => (
            <View key={item.id} style={{ marginBottom: 8 }}>
              <Text style={[g.bodyMedium, { color: g.neutral600 }]}>• {item.text}</Text>
            </View>
          ))}
          {medicalHistory.length > 3 && (
            <Pressable onPress={() => setHistoryModalOpen(true)}>
              <Text style={[g.bodySmall, { color: g.secondaryBlue, marginTop: 4 }]}>
                View all ({medicalHistory.length})
              </Text>
            </Pressable>
          )}
        </Card>

        {/* AI Insights Card */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>AI Insights</Text>
          <Text style={[g.bodySmall, { color: g.neutral500, marginTop: 4 }]}>
            Auto-generated from your medical history
          </Text>
          <View style={{ height: 12 }} />
          {insights.map((insight, index) => (
            <View key={index} style={{ marginBottom: 8 }}>
              <Text style={[g.bodyMedium, { color: g.neutral600 }]}>• {insight}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Conditions</Text>
          <View style={{ height: 8 }} />
          <Text style={[g.bodyMedium, { color: g.neutral600 }]}>Hypertension</Text>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Medications</Text>
          <View style={{ height: 8 }} />
          <Text style={[g.bodyMedium, { color: g.neutral600 }]}>Lisinopril 10mg</Text>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Allergies</Text>
          <View style={{ height: 8 }} />
          <Text style={[g.bodyMedium, { color: g.neutral600 }]}>NKDA</Text>
        </Card>
      </ScrollView>

      {/* Edit Demographics Modal */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setOpen(false)}>
          <View style={{ marginTop: '40%', marginHorizontal: 16, backgroundColor: g.white, borderRadius: 16, padding: 16, ...g.cardShadow }}>
            <Text style={[g.bodyLarge, { color: g.neutral700 }]}>Edit Demographics</Text>
          </View>
        </Pressable>
      </Modal>

      {/* Medical History Modal */}
      <Modal visible={historyModalOpen} transparent animationType="slide" onRequestClose={() => setHistoryModalOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: g.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' }}>
            {/* Header */}
            <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: g.neutral150 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Medical History</Text>
                <Pressable onPress={() => setHistoryModalOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={24} color={g.neutral500} />
                </Pressable>
              </View>
            </View>

            {/* Input Mode Selection or Input Area */}
            {!inputMode ? (
              <View style={{ padding: 20, gap: 12, borderBottomWidth: 1, borderBottomColor: g.neutral150 }}>
                <Text style={[g.bodyMedium, { color: g.neutral600, marginBottom: 8 }]}>
                  Add medical history information
                </Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Pressable
                    onPress={() => setInputMode('voice')}
                    style={{
                      flex: 1,
                      backgroundColor: g.primaryBlue,
                      paddingVertical: 14,
                      borderRadius: 50,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      ...g.buttonShadow,
                    }}
                  >
                    <Ionicons name="mic" size={20} color={g.white} />
                    <Text style={[g.labelMedium, { color: g.white }]}>Speak</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setInputMode('text')}
                    style={{
                      flex: 1,
                      backgroundColor: g.neutral150,
                      paddingVertical: 14,
                      borderRadius: 50,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <Ionicons name="create-outline" size={20} color={g.neutral700} />
                    <Text style={[g.labelMedium, { color: g.neutral700 }]}>Type</Text>
                  </Pressable>
                </View>
              </View>
            ) : inputMode === 'voice' ? (
              <View style={{ padding: 20, alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: g.neutral150 }}>
                <Text style={[g.bodyMedium, { color: g.neutral600 }]}>
                  {isRecording ? 'Listening...' : 'Hold to speak'}
                </Text>
                <MicButton
                  state={isRecording ? 'listening' : 'idle'}
                  onPressIn={handleStartRecording}
                  onPressOut={handleStopRecording}
                  size={68}
                />
                <Pressable onPress={() => setInputMode(null)}>
                  <Text style={[g.bodySmall, { color: g.secondaryBlue }]}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ padding: 20, gap: 12, borderBottomWidth: 1, borderBottomColor: g.neutral150 }}>
                <TextInput
                  style={[
                    g.bodyMedium,
                    {
                      backgroundColor: g.neutral150,
                      borderRadius: 12,
                      padding: 14,
                      minHeight: 100,
                      textAlignVertical: 'top',
                      color: g.neutral700,
                    },
                  ]}
                  placeholder="Type your medical history, symptoms, or any relevant information..."
                  placeholderTextColor={g.neutral400}
                  multiline
                  value={textInput}
                  onChangeText={setTextInput}
                />
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Pressable
                    onPress={() => {
                      setInputMode(null);
                      setTextInput('');
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: g.neutral150,
                      paddingVertical: 12,
                      borderRadius: 50,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={[g.labelMedium, { color: g.neutral700 }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleTextSubmit}
                    disabled={!textInput.trim()}
                    style={{
                      flex: 1,
                      backgroundColor: textInput.trim() ? g.primaryBlue : g.neutral300,
                      paddingVertical: 12,
                      borderRadius: 50,
                      alignItems: 'center',
                      ...g.buttonShadow,
                    }}
                  >
                    <Text style={[g.labelMedium, { color: g.white }]}>Add</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* History List */}
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, gap: 12 }}>
              {medicalHistory.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                  <Ionicons name="document-text-outline" size={48} color={g.neutral400} />
                  <Text style={[g.bodyMedium, { color: g.neutral500, marginTop: 12 }]}>
                    No medical history yet
                  </Text>
                </View>
              ) : (
                medicalHistory.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: g.neutral150,
                      borderRadius: 12,
                      padding: 14,
                      gap: 8,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Text style={[g.bodyMedium, { color: g.neutral700, flex: 1 }]}>
                        {item.text}
                      </Text>
                      <Pressable onPress={() => handleDeleteHistory(item.id)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={18} color={g.severityRed} />
                      </Pressable>
                    </View>
                    <Text style={[g.bodySmall, { color: g.neutral500 }]}>
                      {item.addedAt.toLocaleDateString()} at {item.addedAt.toLocaleTimeString()}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}