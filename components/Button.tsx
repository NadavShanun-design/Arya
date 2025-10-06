import React from 'react';
import { Platform, Pressable, Text, View, ActivityIndicator, ViewStyle } from 'react-native';
import { g } from '@/theme/style-variables';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary';
  style?: ViewStyle | ViewStyle[];
};

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  disabled,
  loading,
  variant = 'primary',
  style,
}) => {
  const isPrimary = variant === 'primary';
  const backgroundColor = isPrimary ? g.primaryBlue : g.neutral150;
  const textColor = isPrimary ? g.white : g.neutral700;
  const shadowStyle = g.buttonShadow as ViewStyle;

  return (
    <Pressable
      android_ripple={Platform.select({ android: { color: '#ffffff22' }, ios: undefined })}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          backgroundColor,
          opacity: pressed && Platform.OS !== 'ios' ? 0.96 : 1,
          paddingVertical: g.ms(14),
          paddingHorizontal: g.ms(20),
          borderRadius: 50,
          alignItems: 'center',
          justifyContent: 'center',
        },
        shadowStyle,
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <Text style={[g.labelMedium, { color: textColor }]}>{title}</Text>
        )}
      </View>
    </Pressable>
  );
};

export default Button;



