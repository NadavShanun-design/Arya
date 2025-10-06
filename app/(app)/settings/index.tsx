import React, { useState } from 'react';
import { View, Text, Switch, Pressable, Alert, ScrollView } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import { useVisitStore } from '@/state/useVisitStore';
import { useThemeStore } from '@/state/useThemeStore';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { BottomNav } from '@/components/BottomNav';

export default function SettingsIndex() {
  const [autoSum, setAutoSum] = useState(true);
  const [share, setShare] = useState(false);
  const [wearables, setWearables] = useState(true);
  const [ehr, setEhr] = useState(false);
  const { purgeAll, log } = useVisitStore();
  const { theme, toggleTheme } = useThemeStore();

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Settings" />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
        <Row label="Auto-summarize visits" value={autoSum} onChange={setAutoSum} />
        <Row label="Share with PCP" value={share} onChange={setShare} />
        <Row label="Use wearables" value={wearables} onChange={setWearables} />
        <Row label="Use EHR" value={ehr} onChange={setEhr} />

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Appearance</Text>
          <View style={{ backgroundColor: g.white, paddingVertical: 6 }}>
            <Item icon="contrast-outline" title={`Theme: ${theme === 'light' ? 'Light' : 'Dark'}`} />
            <Pressable onPress={toggleTheme} style={{ backgroundColor: g.neutral150, padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 6 }}>
              <Text style={[g.labelMedium, { color: g.neutral700 }]}>Toggle light/dark</Text>
            </Pressable>
          </View>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Accounts</Text>
          <Item icon="person-circle-outline" title="Profile" subtitle="Demographics, conditions, meds" />
          <Item icon="shield-checkmark-outline" title="Privacy & Data Usage" subtitle="How your data is handled" />
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Connections</Text>
          <Item icon="link-outline" title="Connect EHR (SMART on FHIR)" subtitle="Not connected" />
          <Item icon="heart-circle-outline" title="Connect Apple Health" subtitle="Health data sharing" />
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Documents</Text>
          <Pressable
            onPress={async () => {
              try {
                const res = await DocumentPicker.getDocumentAsync({ multiple: false });
                if (res.canceled) return;
                Alert.alert('Uploaded', `Selected: ${res.assets?.[0]?.name ?? 'file'}`);
              } catch (e) {
                Alert.alert('Upload failed', String(e));
              }
            }}
            style={{ backgroundColor: g.neutral150, padding: 14, borderRadius: 12, alignItems: 'center' }}
          >
            <Text style={[g.labelMedium, { color: g.neutral700 }]}>Upload medical documents</Text>
          </Pressable>
        </Card>
        <Pressable
          onPress={() => {
            Alert.alert('Delete all data', 'This will remove all local data.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  await purgeAll();
                  log('All data deleted');
                },
              },
            ]);
          }}
          style={{ backgroundColor: '#fee2e2', padding: 12, borderRadius: 10, alignItems: 'center' }}
        >
          <Text style={[g.labelMedium, { color: g.severityRed }]}>Delete all data</Text>
        </Pressable>
      </ScrollView>
      <BottomNav />
    </View>
  );
}

const Row: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void }> = ({ label, value, onChange }) => (
  <View style={{ backgroundColor: g.white, padding: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...g.cardShadow }}>
    <Text style={[g.bodyMedium, { color: g.neutral700 }]}>{label}</Text>
    <Switch value={value} onValueChange={onChange} />
  </View>
);

const Item: React.FC<{ icon: React.ComponentProps<typeof Ionicons>['name']; title: string; subtitle?: string }> = ({ icon, title, subtitle }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
    <Ionicons name={icon} size={20} color={g.neutral600} style={{ marginRight: 10 }} />
    <View style={{ flex: 1 }}>
      <Text style={[g.bodyMedium, { color: g.neutral700 }]}>{title}</Text>
      {subtitle ? <Text style={[g.bodySmall, { color: g.neutral500 }]}>{subtitle}</Text> : null}
    </View>
    <Ionicons name="chevron-forward" size={18} color={g.neutral400} />
  </View>
);


