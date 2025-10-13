import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';

interface WearableDevice {
  id: string;
  name: string;
  brand: string;
  icon: string;
  description: string;
  features: string[];
  isConnected: boolean;
  connectionType: 'Bluetooth' | 'WiFi' | 'USB';
}

const mockWearableDevices: WearableDevice[] = [
  {
    id: 'apple-watch',
    name: 'Apple Watch',
    brand: 'Apple',
    icon: 'watch',
    description: 'Comprehensive health tracking with ECG, blood oxygen, and fitness metrics',
    features: ['Heart Rate', 'ECG', 'Blood Oxygen', 'Sleep Tracking', 'Activity Rings'],
    isConnected: false,
    connectionType: 'Bluetooth'
  },
  {
    id: 'dexcom-g6',
    name: 'Dexcom G6',
    brand: 'Dexcom',
    icon: 'medical',
    description: 'Continuous glucose monitoring for diabetes management',
    features: ['Glucose Monitoring', 'Trend Arrows', 'Alerts', 'Data Sharing'],
    isConnected: false,
    connectionType: 'Bluetooth'
  },
  {
    id: 'oura-ring',
    name: 'Oura Ring',
    brand: 'Oura',
    icon: 'ellipse',
    description: 'Advanced sleep and recovery tracking in a sleek ring design',
    features: ['Sleep Analysis', 'Recovery Score', 'Activity Tracking', 'Temperature'],
    isConnected: false,
    connectionType: 'Bluetooth'
  },
  {
    id: 'fitbit-sense',
    name: 'Fitbit Sense',
    brand: 'Fitbit',
    icon: 'fitness',
    description: 'Premium health smartwatch with stress management and skin temperature',
    features: ['Heart Rate', 'Stress Management', 'Skin Temperature', 'Sleep Score'],
    isConnected: false,
    connectionType: 'Bluetooth'
  },
  {
    id: 'whoop-band',
    name: 'WHOOP 4.0',
    brand: 'WHOOP',
    icon: 'pulse',
    description: 'Performance optimization through strain, recovery, and sleep analysis',
    features: ['Strain Score', 'Recovery Analysis', 'Sleep Coaching', 'HRV Monitoring'],
    isConnected: false,
    connectionType: 'Bluetooth'
  },
  {
    id: 'polar-h10',
    name: 'Polar H10',
    brand: 'Polar',
    icon: 'heart',
    description: 'Precision heart rate monitoring chest strap for athletes',
    features: ['Precision HR', 'Waterproof', 'Long Battery', 'Multiple Sports'],
    isConnected: false,
    connectionType: 'Bluetooth'
  }
];

export default function WearablesScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const [devices, setDevices] = useState<WearableDevice[]>(mockWearableDevices);

  const handleConnectDevice = (deviceId: string) => {
    setDevices(prevDevices => 
      prevDevices.map(device => 
        device.id === deviceId 
          ? { ...device, isConnected: !device.isConnected }
          : device
      )
    );

    const device = devices.find(d => d.id === deviceId);
    if (device) {
      const action = device.isConnected ? 'disconnected from' : 'connected to';
      Alert.alert(
        'Device Connection',
        `Successfully ${action} ${device.name}`,
        [{ text: 'OK' }]
      );
    }
  };

  const WearableDeviceCard: React.FC<{ device: WearableDevice }> = ({ device }) => {
    return (
      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: device.isConnected ? g.primaryBlue : g.neutral200,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons 
              name={device.icon as any} 
              size={24} 
              color={device.isConnected ? g.black : g.neutral600} 
            />
          </View>
          
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Text style={[g.titleXSmall, { color: g.neutral700, marginRight: 8 }]}>
                {device.name}
              </Text>
              <View style={{
                backgroundColor: device.isConnected ? g.successGreen + '20' : g.neutral300,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 8,
              }}>
                <Text style={[g.bodySmall, { 
                  color: device.isConnected ? g.successGreen : g.neutral600,
                  fontSize: 10,
                  fontWeight: '500'
                }]}>
                  {device.isConnected ? 'Connected' : 'Not Connected'}
                </Text>
              </View>
            </View>
            
            <Text style={[g.bodySmall, { color: g.neutral500, marginBottom: 8 }]}>
              {device.brand} • {device.connectionType}
            </Text>
            
            <Text style={[g.bodySmall, { color: g.neutral600, lineHeight: 18 }]}>
              {device.description}
            </Text>
          </View>
        </View>

        <View style={{ marginBottom: 12 }}>
          <Text style={[g.bodySmall, { color: g.neutral700, fontWeight: '500', marginBottom: 6 }]}>
            Features:
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {device.features.map((feature, index) => (
              <View key={index} style={{
                backgroundColor: g.neutral200,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 12,
              }}>
                <Text style={[g.bodySmall, { color: g.neutral600, fontSize: 11 }]}>
                  {feature}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Pressable
          onPress={() => handleConnectDevice(device.id)}
          style={{
            backgroundColor: device.isConnected ? g.neutral200 : g.primaryBlue,
            padding: 12,
            borderRadius: 12,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
          }}
        >
          <Ionicons 
            name={device.isConnected ? 'close-circle' : 'bluetooth'} 
            size={20} 
            color={device.isConnected ? g.neutral700 : g.black} 
            style={{ marginRight: 8 }}
          />
          <Text style={[g.labelMedium, { 
            color: device.isConnected ? g.neutral700 : g.black,
            fontWeight: '500'
          }]}>
            {device.isConnected ? 'Disconnect' : 'Connect Device'}
          </Text>
        </Pressable>
      </Card>
    );
  };

  const connectedDevices = devices.filter(device => device.isConnected);
  const availableDevices = devices.filter(device => !device.isConnected);

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <TopBar title="Wearable Devices" showBackButton={true} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 120 }}>
        {/* Instructions */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="information-circle" size={24} color={g.primaryBlue} style={{ marginRight: 8 }} />
            <Text style={[g.titleXSmall, { color: g.neutral700 }]}>How to Connect</Text>
          </View>
          <Text style={[g.bodySmall, { color: g.neutral600, lineHeight: 20 }]}>
            Tap "Connect Device" on any wearable below to establish a Bluetooth connection. 
            Make sure your device is nearby and in pairing mode.
          </Text>
        </Card>

        {/* Connected Devices */}
        {connectedDevices.length > 0 && (
          <View>
            <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
              Connected Devices ({connectedDevices.length})
            </Text>
            {connectedDevices.map((device) => (
              <WearableDeviceCard key={device.id} device={device} />
            ))}
          </View>
        )}

        {/* Available Devices */}
        <View>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
            Available Devices ({availableDevices.length})
          </Text>
          {availableDevices.map((device) => (
            <WearableDeviceCard key={device.id} device={device} />
          ))}
        </View>

        {/* Bluetooth Status */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Ionicons name="bluetooth" size={20} color={g.primaryBlue} style={{ marginRight: 8 }} />
            <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Bluetooth Status</Text>
          </View>
          <Text style={[g.bodySmall, { color: g.neutral600 }]}>
            Bluetooth is enabled and ready for device connections
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

