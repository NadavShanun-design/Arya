import React, { PropsWithChildren } from 'react';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

type Props = PropsWithChildren<{
  height?: number;
  colors?: string[];
}>;

export const MaskedGradient: React.FC<Props> = ({ children, height = 24, colors = ['transparent', 'black', 'black', 'transparent'] }) => {
  return (
    <MaskedView
      style={{ flex: 1 }}
      maskElement={
        <LinearGradient
          style={{ height: '100%' }}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          colors={[...colors] as any}
          locations={[0, 0.1, 0.9, 1]}
        />
      }
    >
      <View style={{ flex: 1 }}>{children}</View>
    </MaskedView>
  );
};

export default MaskedGradient;


