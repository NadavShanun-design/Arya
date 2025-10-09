import React from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import MaskedGradient from '@/components/MaskedGradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import VitalChip from '@/components/VitalChip';
import { BottomNav } from '@/components/BottomNav';

const Section: React.FC<{ title: string; onPress?: () => void }> = ({ title, onPress }) => {
  const { colors: g } = useTheme();
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[g.titleXSmall, { color: g.neutral700 }]}>{title}</Text>
        <Pressable onPress={onPress} hitSlop={8}>
          <Ionicons name="chevron-forward" size={18} color={g.neutral500} />
        </Pressable>
      </View>
      <View style={{ height: 8 }} />
      <View>
        <Text style={[g.bodyMedium, { color: g.neutral600 }]}>—</Text>
      </View>
    </Card>
  );
};

export default function HomeScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const goSettings = () => router.push('/(app)/(tabs)/settings');
  const vitals = [
    { label: 'BP', value: '152/96', severity: 'high' as const },
    { label: 'HR', value: 88, severity: 'medium' as const },
    { label: 'SpO₂', value: '97%', severity: 'normal' as const },
    { label: 'LDL', value: '172 mg/dL', severity: 'high' as const },
  ];
  const meds = ['Atorvastatin 20 mg nightly', 'Lisinopril 10 mg daily', 'Metoprolol 25 mg twice daily'];
  const conditions = ['Hypertension (Stage 2)', 'Hyperlipidemia', 'Factor V Leiden thrombophilia'];
  const allergies = ['Penicillin (rash)', 'Sulfa drugs (hives)'];
  const carePlan = ['Check BP daily (target: <130/80)', '30 min moderate activity 3-4×/week', 'Lipid panel recheck in 3 months', 'Follow-up: 4 weeks'];
  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar
          title="Home"
          right={
            <Pressable onPress={goSettings} hitSlop={10} style={{ padding: 6 }}>
              <Ionicons name="settings-outline" size={22} color={g.neutral600} />
            </Pressable>
          }
        />
      </View>
      <MaskedGradient>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 120 }}>
          <Text style={[g.titleLarge, { color: g.neutral700 }]}>My Cardiovascular Health</Text>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Vitals</Text>
              <Pressable hitSlop={8}>
                <Ionicons name="chevron-forward" size={18} color={g.neutral500} />
              </Pressable>
            </View>
            <View style={{ height: 8 }} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {vitals.map(v => (
                <VitalChip key={v.label} label={v.label} value={v.value} severity={v.severity} />
              ))}
            </View>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Conditions</Text>
              <Pressable hitSlop={8}>
                <Ionicons name="chevron-forward" size={18} color={g.neutral500} />
              </Pressable>
            </View>
            <View style={{ height: 8 }} />
            {conditions.map(c => (
              <Text key={c} style={[g.bodyMedium, { color: g.neutral600 }]}>{'• ' + c}</Text>
            ))}
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Medications</Text>
              <Pressable hitSlop={8}>
                <Ionicons name="chevron-forward" size={18} color={g.neutral500} />
              </Pressable>
            </View>
            <View style={{ height: 8 }} />
            {meds.map(m => (
              <Text key={m} style={[g.bodyMedium, { color: g.neutral600 }]}>{'• ' + m}</Text>
            ))}
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Allergies</Text>
              <Pressable hitSlop={8}>
                <Ionicons name="chevron-forward" size={18} color={g.neutral500} />
              </Pressable>
            </View>
            <View style={{ height: 8 }} />
            {allergies.map(a => (
              <Text key={a} style={[g.bodyMedium, { color: g.neutral600 }]}>{'• ' + a}</Text>
            ))}
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Care Plan</Text>
              <Pressable hitSlop={8}>
                <Ionicons name="chevron-forward" size={18} color={g.neutral500} />
              </Pressable>
            </View>
            <View style={{ height: 8 }} />
            {carePlan.map(c => (
              <Text key={c} style={[g.bodyMedium, { color: g.neutral600 }]}>{'• ' + c}</Text>
            ))}
          </Card>
        </ScrollView>
      </MaskedGradient>
      <BottomNav />
    </View>
  );
}


