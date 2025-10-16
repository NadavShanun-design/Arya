import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Share, Alert } from 'react-native';
import { g } from '@/theme/style-variables';
import { useLocalSearchParams, router } from 'expo-router';
import { useVisitStore } from '@/state/useVisitStore';
import { Ionicons } from '@expo/vector-icons';
import Card from '@/components/Card';

export default function TranscriptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits, load } = useVisitStore();
  const [visit, setVisit] = useState<any>(null);

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const found = visits.find((v) => v.id === id);
    setVisit(found);
  }, [visits, id]);

  const handleShare = async () => {
    if (!visit) return;

    const dateStr = new Date(visit.startedAt).toLocaleString();
    const duration = Math.round((visit.endedAt - visit.startedAt) / 1000 / 60);
    
    let transcript = `Visit Transcript\n`;
    transcript += `Date: ${dateStr}\n`;
    transcript += `Duration: ${duration} minutes\n`;
    if (visit.facility) transcript += `Facility: ${visit.facility}\n`;
    if (visit.clinician) transcript += `Clinician: ${visit.clinician}\n`;
    transcript += `\n---\n\n`;

    visit.transcript.forEach((item: any) => {
      const time = new Date(item.t).toLocaleTimeString();
      const speaker = item.speaker === 'me' ? 'Patient' : 
                     item.speaker === 'clinician' ? 'Clinician' : 'Unknown';
      transcript += `[${time}] ${speaker}: ${item.text}\n\n`;
    });

    if (visit.keyMoments.length > 0) {
      transcript += `\nKey Moments:\n`;
      visit.keyMoments.forEach((m: string, i: number) => transcript += `${i + 1}. ${m}\n`);
    }

    if (visit.followUps.length > 0) {
      transcript += `\nFollow-ups:\n`;
      visit.followUps.forEach((f: string, i: number) => transcript += `${i + 1}. ${f}\n`);
    }

    if (visit.medChanges.length > 0) {
      transcript += `\nMedication Changes:\n`;
      visit.medChanges.forEach((m: string, i: number) => transcript += `${i + 1}. ${m}\n`);
    }

    try {
      await Share.share({
        message: transcript,
        title: `Visit Transcript - ${dateStr}`,
      });
    } catch (error) {
      Alert.alert('Error', 'Could not share transcript');
    }
  };

  if (!visit) {
    return (
      <View style={{ flex: 1, backgroundColor: g.neutral150, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={[g.bodyMedium, { color: g.neutral500 }]}>Loading...</Text>
      </View>
    );
  }

  const date = new Date(visit.startedAt);
  const dateStr = date.toLocaleDateString();
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const duration = Math.round((visit.endedAt - visit.startedAt) / 1000 / 60);

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      {/* Header */}
      <View 
        style={{ 
          paddingHorizontal: 16, 
          paddingTop: 12, 
          paddingBottom: 8,
          backgroundColor: g.white,
          ...g.cardShadow,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color={g.neutral700} />
          </Pressable>
          <Text style={[g.titleXSmall, { color: g.neutral700, flex: 1, marginLeft: 16 }]}>
            Transcript Details
          </Text>
          <Pressable
            onPress={handleShare}
            hitSlop={8}
            style={{
              backgroundColor: g.primaryBlue,
              borderRadius: 20,
              padding: 8,
            }}
          >
            <Ionicons name="share-outline" size={20} color={g.white} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {/* Visit Info Card */}
        <Card>
          <View style={{ gap: 12 }}>
            <Text style={[g.labelLarge, { color: g.neutral900 }]}>
              {visit.facility || 'Medical Visit'}
            </Text>
            
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="calendar-outline" size={16} color={g.neutral500} />
                <Text style={[g.bodySmall, { color: g.neutral600 }]}>
                  {dateStr} at {timeStr}
                </Text>
              </View>
              
              {visit.clinician && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="person-outline" size={16} color={g.neutral500} />
                  <Text style={[g.bodySmall, { color: g.neutral600 }]}>
                    Dr. {visit.clinician}
                  </Text>
                </View>
              )}
              
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="time-outline" size={16} color={g.neutral500} />
                <Text style={[g.bodySmall, { color: g.neutral600 }]}>
                  {duration} minutes
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Key Moments */}
        {visit.keyMoments.length > 0 && (
          <Card>
            <Text style={[g.labelMedium, { color: g.neutral900, marginBottom: 8 }]}>
              Key Moments
            </Text>
            {visit.keyMoments.map((moment: string, i: number) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Text style={[g.bodySmall, { color: g.primaryBlue }]}>•</Text>
                <Text style={[g.bodySmall, { color: g.neutral700, flex: 1 }]}>
                  {moment}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* Follow-ups */}
        {visit.followUps.length > 0 && (
          <Card>
            <Text style={[g.labelMedium, { color: g.neutral900, marginBottom: 8 }]}>
              Follow-ups
            </Text>
            {visit.followUps.map((followUp: string, i: number) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Text style={[g.bodySmall, { color: g.primaryBlue }]}>•</Text>
                <Text style={[g.bodySmall, { color: g.neutral700, flex: 1 }]}>
                  {followUp}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* Medication Changes */}
        {visit.medChanges.length > 0 && (
          <Card>
            <Text style={[g.labelMedium, { color: g.neutral900, marginBottom: 8 }]}>
              Medication Changes
            </Text>
            {visit.medChanges.map((change: string, i: number) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Text style={[g.bodySmall, { color: g.severityRed }]}>•</Text>
                <Text style={[g.bodySmall, { color: g.neutral700, flex: 1 }]}>
                  {change}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* Full Transcript */}
        <Card>
          <Text style={[g.labelMedium, { color: g.neutral900, marginBottom: 12 }]}>
            Full Transcript
          </Text>
          
          {visit.transcript.map((item: any, i: number) => {
            const time = new Date(item.t).toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            });
            const isPatient = item.speaker === 'me';
            const speaker = isPatient ? 'You' : 
                          item.speaker === 'clinician' ? 'Clinician' : 'Unknown';
            
            return (
              <View 
                key={i} 
                style={{ 
                  marginBottom: 16,
                  paddingBottom: 16,
                  borderBottomWidth: i < visit.transcript.length - 1 ? 1 : 0,
                  borderBottomColor: g.neutral150,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Text style={[g.bodySmall, { color: g.primaryBlue, fontWeight: '600' }]}>
                    {speaker}
                  </Text>
                  <Text style={[g.bodySmall, { color: g.neutral400 }]}>
                    {time}
                  </Text>
                </View>
                <Text style={[g.bodyMedium, { color: g.neutral700 }]}>
                  {item.text}
                </Text>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}