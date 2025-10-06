import React from 'react';
import { View, Text } from 'react-native';
import { g } from '@/theme/style-variables';

type VitalChipProps = {
  label: string;
  value: string | number;
  severity?: 'low' | 'medium' | 'high' | 'normal';
};

export const VitalChip: React.FC<VitalChipProps> = ({ label, value, severity = 'normal' }) => {
  const color =
    severity === 'high'
      ? g.severityRed
      : severity === 'medium'
      ? g.severityYellow
      : severity === 'low'
      ? g.secondaryBlue
      : g.severityGreen;
  return (
    <View
      style={{
        backgroundColor: g.neutral150,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <Text style={[g.bodySmall, { color: g.neutral600 }]}>{label}</Text>
      <Text style={[g.bodySmall, { color }]}>{String(value)}</Text>
    </View>
  );
};

export default VitalChip;



