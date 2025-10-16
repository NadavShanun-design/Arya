import React, { useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Share } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import { useVisitStore } from '@/state/useVisitStore';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';

export default function TranscriptionsScreen() {
  const { visits, load } = useVisitStore();

  useEffect(() => {
    load();
  }, []);

  const handleShare = async (visitId: string) => {
    const visit = visits.find((v) => v.id === visitId);
    if (!visit) return;

    // Format transcript for sharing
    const dateStr = new Date(visit.startedAt).toLocaleString();
    const duration = Math.round((visit.endedAt - visit.startedAt) / 1000 / 60);
    
    let transcript = `Visit Transcript\n`;
    transcript += `Date: ${dateStr}\n`;
    transcript += `Duration: ${duration} minutes\n`;
    if (visit.facility) transcript += `Facility: ${visit.facility}\n`;
    if (visit.clinician) transcript += `Clinician: ${visit.clinician}\n`;
    transcript += `\n---\n\n`;

    visit.transcript.forEach((item) => {
      const time = new Date(item.t).toLocaleTimeString();
      const speaker = item.speaker === 'me' ? 'Patient' : 
                     item.speaker === 'clinician' ? 'Clinician' : 'Unknown';
      transcript += `[${time}] ${speaker}: ${item.text}\n\n`;
    });

    if (visit.keyMoments.length > 0) {
      transcript += `\nKey Moments:\n`;
      visit.keyMoments.forEach((m, i) => transcript += `${i + 1}. ${m}\n`);
    }

    if (visit.followUps.length > 0) {
      transcript += `\nFollow-ups:\n`;
      visit.followUps.forEach((f, i) => transcript += `${i + 1}. ${f}\n`);
    }

    if (visit.medChanges.length > 0) {
      transcript += `\nMedication Changes:\n`;
      visit.medChanges.forEach((m, i) => transcript += `${i + 1}. ${m}\n`);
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

  const handleViewDetails = (visitId: string) => {
    router.push(`/(app)/transcriptions/${visitId}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Transcriptions" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {visits.length === 0 ? (
          <EmptyState 
            title="No transcriptions yet" 
            subtitle="Your visit transcripts will appear here"
          />
        ) : (
          visits
            .slice()
            .reverse()
            .map((visit) => (
              <TranscriptCard
                key={visit.id}
                visit={visit}
                onShare={() => handleShare(visit.id)}
                onViewDetails={() => handleViewDetails(visit.id)}
              />
            ))
        )}
      </ScrollView>
    </View>
  );
}

type TranscriptCardProps = {
  visit: any;
  onShare: () => void;
  onViewDetails: () => void;
};

const TranscriptCard: React.FC<TranscriptCardProps> = ({ visit, onShare, onViewDetails }) => {
  const date = new Date(visit.startedAt);
  const dateStr = date.toLocaleDateString();
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const duration = Math.round((visit.endedAt - visit.startedAt) / 1000 / 60);
  const transcriptCount = visit.transcript.length;

  return (
    <Card>
      <View style={{ gap: 12 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={[g.labelLarge, { color: g.neutral900 }]}>
              {visit.facility || 'Medical Visit'}
            </Text>
            <Text style={[g.bodySmall, { color: g.neutral500, marginTop: 4 }]}>
              {dateStr} at {timeStr}
            </Text>
          </View>
          <Pressable
            onPress={onShare}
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

        {/* Details */}
        {visit.clinician && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="person-outline" size={16} color={g.neutral500} />
            <Text style={[g.bodySmall, { color: g.neutral600 }]}>
              Dr. {visit.clinician}
            </Text>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="time-outline" size={16} color={g.neutral500} />
            <Text style={[g.bodySmall, { color: g.neutral600 }]}>
              {duration} min
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="chatbubbles-outline" size={16} color={g.neutral500} />
            <Text style={[g.bodySmall, { color: g.neutral600 }]}>
              {transcriptCount} exchanges
            </Text>
          </View>
        </View>

        {/* Preview */}
        {visit.transcript.length > 0 && (
          <View 
            style={{ 
              backgroundColor: g.neutral150, 
              padding: 12, 
              borderRadius: 8,
              marginTop: 4,
            }}
          >
            <Text 
              style={[g.bodySmall, { color: g.neutral700 }]} 
              numberOfLines={2}
            >
              {visit.transcript[0].text}
            </Text>
          </View>
        )}

        {/* View Details Button */}
        <Pressable
          onPress={onViewDetails}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 8,
            gap: 6,
          }}
        >
          <Text style={[g.labelMedium, { color: g.primaryBlue }]}>
            View Full Transcript
          </Text>
          <Ionicons name="chevron-forward" size={16} color={g.primaryBlue} />
        </Pressable>
      </View>
    </Card>
  );
};