import React, { useState } from 'react';
import { View, Text, Modal, Pressable } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';

export default function ProfileIndex() {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Profile" />
      </View>
      <View style={{ padding: 16, gap: 16 }}>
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
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setOpen(false)}>
          <View style={{ marginTop: '40%', marginHorizontal: 16, backgroundColor: g.white, borderRadius: 16, padding: 16, ...g.cardShadow }}>
            <Text style={[g.bodyLarge, { color: g.neutral700 }]}>Edit Demographics</Text>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}



