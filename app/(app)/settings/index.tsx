import React, { useState } from 'react';
import { View, Text, Switch, Pressable, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import { useVisitStore } from '@/state/useVisitStore';
import { useThemeStore } from '@/state/useThemeStore';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import { BottomNav } from '@/components/BottomNav';

export default function SettingsIndex() {
  const router = useRouter();
  const [autoSum, setAutoSum] = useState(true);
  const { log } = useVisitStore();
  const { theme, toggleTheme } = useThemeStore();
  const { signOut, user, isGuest } = useSupabaseAuth();
  const { colors: g } = useTheme();

  // Components that need access to theme
  const Row: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void }> = ({ label, value, onChange }) => (
    <View style={{ backgroundColor: g.white, padding: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...g.cardShadow }}>
      <Text style={[g.bodyMedium, { color: g.neutral700 }]}>{label}</Text>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );

  const Item: React.FC<{ 
    icon: React.ComponentProps<typeof Ionicons>['name']; 
    title: string; 
    subtitle?: string;
    onPress?: () => void;
  }> = ({ icon, title, subtitle, onPress }) => (
    <Pressable 
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
      disabled={!onPress}
    >
      <Ionicons name={icon} size={20} color={g.neutral600} style={{ marginRight: 10 }} />
      <View style={{ flex: 1 }}>
        <Text style={[g.bodyMedium, { color: g.neutral700 }]}>{title}</Text>
        {subtitle ? <Text style={[g.bodySmall, { color: g.neutral500 }]}>{subtitle}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={g.neutral400} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Settings" />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
        <Row label="Auto-summarize visits" value={autoSum} onChange={setAutoSum} />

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
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Health Profile</Text>
          <Item 
            icon="person-circle-outline" 
            title="Health Profile" 
            subtitle="Demographics, medical history, health goals" 
            onPress={() => router.push('/profile')}
          />
          <Item 
            icon="mic-outline" 
            title="Speak about your medical history" 
            subtitle="Record your medical history with voice or text" 
            onPress={() => router.push('/medical-history')}
          />
          <Item 
            icon="document-text-outline" 
            title="Transcripts" 
            subtitle="View and manage your conversation transcripts" 
            onPress={() => router.push('/transcripts')}
          />
          <Item icon="shield-checkmark-outline" title="Privacy & Data Usage" subtitle="How your data is handled" />
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Health Connections</Text>
          <Item 
            icon="link-outline" 
            title="Connect EHR (MyChart)" 
            subtitle="Connect to your electronic health records" 
            onPress={() => router.push('/ehr-connection')}
          />
          <Item 
            icon="heart-circle-outline" 
            title="Connect Apple Health" 
            subtitle="Sync heart rate, steps, and health data" 
            onPress={() => router.push('/apple-health')}
          />
          <Item 
            icon="watch-outline" 
            title="Wearable Devices" 
            subtitle="Connect fitness trackers and health monitors" 
            onPress={() => router.push('/wearables')}
          />
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>System</Text>
          <Pressable
            onPress={() => {
              // Open iOS Settings app to this app's section
              Alert.alert(
                'Open System Settings',
                'This will open the iOS Settings app where you can manage permissions and other system settings for Arya.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Open Settings', 
                    onPress: () => {
                      // Note: This would require linking to iOS settings
                      Alert.alert('System Settings', 'System settings integration coming soon!');
                    }
                  }
                ]
              );
            }}
            style={{ backgroundColor: g.neutral150, padding: 14, borderRadius: 12, alignItems: 'center', marginBottom: 8 }}
          >
            <Text style={[g.labelMedium, { color: g.neutral700 }]}>Open System Settings</Text>
          </Pressable>
        </Card>

        {/* Account Section */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Account</Text>
          <View style={{ backgroundColor: g.neutral150, padding: 14, borderRadius: 12, marginBottom: 8 }}>
                   <Text style={[g.bodySmall, { color: g.neutral600, marginBottom: 4 }]}>
                     {isGuest ? 'Signed in as Guest' : `Signed in as ${user?.email || 'User'}`}
                   </Text>
            <Text style={[g.bodySmall, { color: g.neutral500 }]}>
              {isGuest ? 'Limited features available' : 'Full access to all features'}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              Alert.alert(
                'Sign Out',
                'Are you sure you want to sign out?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await signOut();
                        // Navigation will be handled by the auth context
                      } catch (error) {
                        Alert.alert('Error', 'Failed to sign out. Please try again.');
                      }
                    },
                  },
                ]
              );
            }}
            style={{ backgroundColor: g.severityRed + '20', padding: 14, borderRadius: 12, alignItems: 'center' }}
          >
            <Text style={[g.labelMedium, { color: g.severityRed, fontWeight: '500' }]}>Sign Out</Text>
          </Pressable>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Developer</Text>
          <Pressable
            onPress={() => router.push('/(app)/local-test')}
            style={{ backgroundColor: g.neutral150, padding: 14, borderRadius: 12, alignItems: 'center' }}
          >
            <Text style={[g.labelMedium, { color: g.neutral700 }]}>Local Test Transcription</Text>
          </Pressable>
        </Card>

        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Documents</Text>
          <Pressable
            onPress={() => router.push('/document-management')}
            style={{ backgroundColor: g.neutral150, padding: 14, borderRadius: 12, alignItems: 'center' }}
          >
            <Text style={[g.labelMedium, { color: g.neutral700 }]}>Manage Documents</Text>
          </Pressable>
        </Card>
      </ScrollView>
      <BottomNav />
    </View>
  );
}



