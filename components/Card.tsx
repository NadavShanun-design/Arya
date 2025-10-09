import React, { PropsWithChildren } from 'react';
import { View, ViewStyle } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';

type CardProps = PropsWithChildren<{
  style?: ViewStyle | ViewStyle[];
}>;

export const Card: React.FC<CardProps> = ({ children, style }) => {
  const { colors: g } = useTheme();
  
  return (
    <View
      style={[
        {
          backgroundColor: g.white,
          borderRadius: 16,
          padding: 16,
        },
        g.cardShadow as ViewStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
};

export default Card;



