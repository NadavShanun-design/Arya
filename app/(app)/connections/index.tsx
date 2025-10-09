import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Button from '@/components/Button';
import { useAppStore } from '@/state/useAppStore';

export default function ConnectionsIndex() {
  const { colors: g } = useTheme();
  const connections = useAppStore((s) => s.connections);
  
  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Connections" />
      </View>
      <View style={{ padding: 16, gap: 12 }}>
        <Row title="Apple Health" connected={connections.appleHealth.connected} />
        <Row title="Fitbit" connected={connections.fitbit.connected} />
        <Row title="EHR (SMART on FHIR)" connected={false} />
        <Text style={[g.bodySmall, { color: g.neutral500 }]}>Your data stays private. You can manage permissions at any time.</Text>
      </View>
    </View>
  );
}

const Row: React.FC<{ title: string; connected: boolean }> = ({ title, connected }) => {
  const { colors: g } = useTheme();
  
  return (
    <View style={{ 
      backgroundColor: g.white, 
      borderRadius: 12, 
      padding: 14, 
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'space-between', 
      ...g.cardShadow 
    }}>
      <Text style={[g.bodyMedium, { color: g.neutral700 }]}>{title}</Text>
      <View style={{ 
        paddingHorizontal: 10, 
        paddingVertical: 4, 
        borderRadius: 999, 
        backgroundColor: connected ? g.successGreen + '20' : g.severityRed + '20' 
      }}>
        <Text style={[g.bodySmall, { color: connected ? g.successGreen : g.severityRed }]}>
          {connected ? 'Connected' : 'Not connected'}
        </Text>
      </View>
    </View>
  );
};


