import React, { useState } from 'react';
import { View, Pressable, Text, Modal } from 'react-native';
import { g } from '@/theme/style-variables';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';

export const Hamburger: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable onPress={() => setOpen(true)} hitSlop={8}>
        <Ionicons name="menu-outline" size={24} color={g.neutral700} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)}>
          <View
            style={{
              position: 'absolute',
              top: 56,
              right: 16,
              backgroundColor: g.white,
              borderRadius: 12,
              padding: 12,
              gap: 12,
              ...g.cardShadow,
            }}
          >
            <Link href="/(app)/settings" asChild>
              <Pressable><Text style={[g.bodyMedium, { color: g.neutral700 }]}>Settings</Text></Pressable>
            </Link>
            <Link href="/(app)/profile" asChild>
              <Pressable><Text style={[g.bodyMedium, { color: g.neutral700 }]}>Profile</Text></Pressable>
            </Link>
            <Link href="/(app)/connections" asChild>
              <Pressable><Text style={[g.bodyMedium, { color: g.neutral700 }]}>Connections</Text></Pressable>
            </Link>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default Hamburger;



