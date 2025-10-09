import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import Hamburger from '@/components/Hamburger';
import { Ionicons } from '@expo/vector-icons';

type TopBarProps = {
  title?: string;
  showHamburger?: boolean;
  showBackButton?: boolean;
  right?: React.ReactNode;
};

export const TopBar: React.FC<TopBarProps> = ({ title, showHamburger = false, showBackButton = false, right }) => {
  const router = useRouter();
  const { colors: g } = useTheme();

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <View
      style={{
        height: 64, // Increased height
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 16, // More padding to move content further down from status bar
        paddingBottom: 8,
      }}
    >
      {/* Left side - Back button or hamburger */}
      <View style={{ width: 50, alignItems: 'flex-start' }}>
        {showBackButton ? (
          <Pressable
            onPress={handleBackPress}
            style={{
              padding: 12, // Increased padding for larger tap area
              borderRadius: 25, // Larger tap area
              backgroundColor: g.neutral200,
              minWidth: 44, // iOS minimum tap target
              minHeight: 44, // iOS minimum tap target
              alignItems: 'center',
              justifyContent: 'center',
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} // Extra tap area
          >
            <Ionicons name="chevron-back" size={24} color={g.neutral700} />
          </Pressable>
        ) : showHamburger ? (
          <Hamburger />
        ) : null}
      </View>

      {/* Center - Title */}
      <Text style={[g.titleXSmall, { color: g.neutral700, flex: 1, textAlign: 'center' }]}>{title}</Text>

      {/* Right side */}
      <View style={{ width: 50, alignItems: 'flex-end' }}>
        {right || <View style={{ width: 44 }} />}
      </View>
    </View>
  );
};

export default TopBar;



