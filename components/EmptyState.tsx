import React from 'react';
import { View, Text } from 'react-native';
import { g } from '@/theme/style-variables';

type Props = {
  title: string;
  subtitle?: string;
};

export const EmptyState: React.FC<Props> = ({ title, subtitle }) => {
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 6 }}>
      <Text style={[g.bodyLarge, { color: g.neutral700 }]}>{title}</Text>
      {subtitle ? (
        <Text style={[g.bodyMedium, { color: g.neutral500, textAlign: 'center' }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
};

export default EmptyState;



