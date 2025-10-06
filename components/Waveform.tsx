import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';

interface WaveformProps {
  isActive: boolean;
  audioLevel?: number; // 0-1 scale
  color?: string;
}

export const Waveform: React.FC<WaveformProps> = ({
  isActive,
  audioLevel = 0,
  color = '#3B66FD',
}) => {
  const bar1 = useSharedValue(0.3);
  const bar2 = useSharedValue(0.5);
  const bar3 = useSharedValue(0.8);
  const bar4 = useSharedValue(0.5);
  const bar5 = useSharedValue(0.3);

  useEffect(() => {
    if (isActive) {
      // Animate bars based on audio level
      const intensity = Math.max(0.2, audioLevel);
      
      bar1.value = withRepeat(
        withSequence(
          withTiming(0.3 * intensity, { duration: 300, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.6 * intensity, { duration: 300, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      
      bar2.value = withRepeat(
        withSequence(
          withTiming(0.5 * intensity, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.8 * intensity, { duration: 400, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      
      bar3.value = withRepeat(
        withSequence(
          withTiming(0.8 * intensity, { duration: 350, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0 * intensity, { duration: 350, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      
      bar4.value = withRepeat(
        withSequence(
          withTiming(0.5 * intensity, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.8 * intensity, { duration: 400, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      
      bar5.value = withRepeat(
        withSequence(
          withTiming(0.3 * intensity, { duration: 300, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.6 * intensity, { duration: 300, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      // Reset to idle state
      bar1.value = withTiming(0.3, { duration: 200 });
      bar2.value = withTiming(0.5, { duration: 200 });
      bar3.value = withTiming(0.8, { duration: 200 });
      bar4.value = withTiming(0.5, { duration: 200 });
      bar5.value = withTiming(0.3, { duration: 200 });
    }
  }, [isActive, audioLevel]);

  const createBarStyle = (bar: any, maxHeight: number) =>
    useAnimatedStyle(() => ({
      height: bar.value * maxHeight,
    }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.bar, { backgroundColor: color }, createBarStyle(bar1, 20)]} />
      <Animated.View style={[styles.bar, { backgroundColor: color }, createBarStyle(bar2, 30)]} />
      <Animated.View style={[styles.bar, { backgroundColor: color }, createBarStyle(bar3, 40)]} />
      <Animated.View style={[styles.bar, { backgroundColor: color }, createBarStyle(bar4, 30)]} />
      <Animated.View style={[styles.bar, { backgroundColor: color }, createBarStyle(bar5, 20)]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bar: {
    width: 4,
    borderRadius: 2,
  },
});