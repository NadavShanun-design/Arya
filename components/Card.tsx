import React, { PropsWithChildren } from 'react';
import { View, ViewStyle } from 'react-native';
import { g } from '@/theme/style-variables';

type CardProps = PropsWithChildren<{
  style?: ViewStyle | ViewStyle[];
}>;

export const Card: React.FC<CardProps> = ({ children, style }) => {
  return (
    <View
      style={[
        {
          backgroundColor: g.white,
          borderRadius: g.ms(16),
          padding: g.ms(16),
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



