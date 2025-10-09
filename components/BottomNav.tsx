import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/providers/ThemeProvider';

export const BottomNav = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { colors: g } = useTheme();

  const isActive = (route: string) => {
    // Smart matching - check if we're on the right page
    if (route === 'home') return pathname.includes('/home');
    if (route === 'record') return pathname.includes('/record');
    if (route === 'settings') return pathname.includes('/settings');
    return false;
  };

  return (
    <View style={{
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: g.white,
      height: 80,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingBottom: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: g.neutral300,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 50,
      zIndex: 50,
    }}>
      <Pressable
        onPress={() => router.push('/(app)/(tabs)/home')}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
        }}
      >
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: isActive('home') ? g.primaryBlue : g.neutral200,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        }}>
          <Ionicons 
            name="home" 
            size={24} 
            color={isActive('home') ? g.black : g.neutral600} 
          />
        </View>
        <Text style={{
          fontSize: 11,
          fontWeight: '600',
          color: isActive('home') ? g.primaryBlue : g.neutral600,
          marginTop: 2,
        }}>
          Home
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push('/(app)/(tabs)/record')}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
        }}
      >
        <View style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: isActive('record') ? g.primaryBlue : g.neutral200,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        }}>
          <Ionicons 
            name="mic" 
            size={28} 
            color={isActive('record') ? g.black : g.neutral600} 
          />
        </View>
        <Text style={{
          fontSize: 11,
          fontWeight: '600',
          color: isActive('record') ? g.primaryBlue : g.neutral600,
          marginTop: 2,
        }}>
          Record
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push('/(app)/settings')}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
        }}
      >
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: isActive('settings') ? g.primaryBlue : g.neutral200,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        }}>
          <Ionicons 
            name="settings" 
            size={24} 
            color={isActive('settings') ? g.black : g.neutral600} 
          />
        </View>
        <Text style={{
          fontSize: 11,
          fontWeight: '600',
          color: isActive('settings') ? g.primaryBlue : g.neutral600,
          marginTop: 2,
        }}>
          Settings
        </Text>
      </Pressable>
    </View>
  );
};

export default BottomNav;