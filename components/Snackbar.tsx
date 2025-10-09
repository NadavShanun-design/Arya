import React, { useEffect, useRef } from 'react';
import { Animated, Text, ViewStyle } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';

type Props = {
  text: string;
  color?: string;
  visible: boolean;
  onHide?: () => void;
};

export const Snackbar: React.FC<Props> = ({ text, color, visible, onHide }) => {
  const { colors: g } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start(() => {
        setTimeout(() => {
          Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(
            onHide,
          );
        }, 2000);
      });
    }
  }, [visible, opacity, onHide]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        ({
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: 24,
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 10,
          backgroundColor: g.white,
        } as ViewStyle),
        g.cardShadow as ViewStyle,
        { opacity },
      ]}
    >
      <Text style={[g.bodyMedium, { color: color || g.neutral800 }]}>{text}</Text>
    </Animated.View>
  );
};

export default Snackbar;



