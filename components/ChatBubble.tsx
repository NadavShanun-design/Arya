import React from 'react';
import { View, Text } from 'react-native';
import { g } from '@/theme/style-variables';

type Props = {
  role: 'patient' | 'ai' | 'clinician';
  text: string;
};

export const ChatBubble: React.FC<Props> = ({ role, text }) => {
  const isRight = role === 'patient';
  const bg = isRight ? g.primaryBlue : g.neutral150;
  const color = isRight ? g.white : g.neutral900;
  return (
    <View
      style={{
        alignSelf: isRight ? 'flex-end' : 'flex-start',
        backgroundColor: bg,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 16,
        maxWidth: '80%',
        marginVertical: 6,
        ...(isRight ? g.buttonShadow : g.cardShadow),
      }}
    >
      <Text style={[g.bodyMedium, { color }]}>{text}</Text>
    </View>
  );
};

export default ChatBubble;



