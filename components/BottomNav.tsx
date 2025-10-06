import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export const BottomNav = () => {
  const router = useRouter();
  const pathname = usePathname();

  const isActive = (route: string) => {
    // Smart matching - check if we're on the right page
    if (route === 'home') return pathname.includes('/home');
    if (route === 'record') return pathname.includes('/record');
    if (route === 'settings') return pathname.includes('/settings');
    return false;
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => router.push('/(app)/(tabs)/home')}
        style={styles.tab}
      >
        <View style={[
          styles.iconCircle,
          isActive('home') && styles.iconCircleActive
        ]}>
          <Ionicons 
            name="home" 
            size={24} 
            color={isActive('home') ? '#FFFFFF' : '#64748b'} 
          />
        </View>
        <Text style={[
          styles.label,
          isActive('home') && styles.labelActive
        ]}>
          Home
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push('/(app)/(tabs)/record')}
        style={styles.tab}
      >
        <View style={[
          styles.micCircle,
          isActive('record') && styles.micCircleActive
        ]}>
          <Ionicons 
            name="mic" 
            size={28} 
            color={isActive('record') ? '#FFFFFF' : '#64748b'}
          />
        </View>
        <Text style={[
          styles.label,
          isActive('record') && styles.labelActive
        ]}>
          Record
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push('/(app)/settings')}
        style={styles.tab}
      >
        <View style={[
          styles.iconCircle,
          isActive('settings') && styles.iconCircleActive
        ]}>
          <Ionicons 
            name="settings" 
            size={24} 
            color={isActive('settings') ? '#FFFFFF' : '#64748b'} 
          />
        </View>
        <Text style={[
          styles.label,
          isActive('settings') && styles.labelActive
        ]}>
          Settings
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    height: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 50,
    zIndex: 50,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconCircleActive: {
    backgroundColor: '#3B66FD',
  },
  micCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  micCircleActive: {
    backgroundColor: '#3B66FD',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  labelActive: {
    color: '#3B66FD',
  },
});
