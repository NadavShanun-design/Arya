import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { g } from '@/theme/style-variables';
import { Waveform } from './Waveform';

type MicState = 'idle' | 'listening' | 'processing';

type Props = {
  state: MicState;
  onPressIn?: () => void;
  onPressOut?: () => void;
  onPress?: () => void;
  size?: number;
  audioLevel?: number; // 0-1 scale for waveform animation
};

export const MicButton: React.FC<Props> = ({ state, onPressIn, onPressOut, onPress, size = 68, audioLevel = 0 }) => {
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (state === 'listening') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(ring, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(ring, { toValue: 0, duration: 900, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
  }, [state, ring]);

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {state === 'listening' ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size + 24,
            height: size + 24,
            borderRadius: 999,
            backgroundColor: g.primaryBlue,
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.05] }),
            transform: [
              { scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
            ],
          }}
        />
      ) : null}
      <Pressable
        android_ripple={{ color: '#ffffff22' }}
        onPressIn={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onPressIn?.();
        }}
        onPressOut={() => {
          onPressOut?.();
        }}
        onPress={onPress}
        style={{
          width: size,
          height: size,
          borderRadius: 999,
          backgroundColor: g.primaryBlue,
          alignItems: 'center',
          justifyContent: 'center',
          ...(g.buttonShadow as object),
        }}
      >
        {state === 'processing' ? (
          <ActivityIndicator color={g.white} />
        ) : state === 'listening' ? (
          <Waveform isActive={true} audioLevel={audioLevel} color={g.white} />
        ) : (
          <Ionicons name="mic" size={28} color={g.white} />
        )}
      </Pressable>
    </View>
  );
};

export default MicButton;


