import React, { useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { g } from '@/theme/style-variables';
import ChatBubble from '@/components/ChatBubble';
import MicButton from '@/components/MicButton';

type Message = { id: string; role: 'patient' | 'ai' | 'clinician'; text: string };

type Props = {
  initialMessages?: Message[];
  showCaption?: boolean;
};

export const ChatShell: React.FC<Props> = ({ initialMessages = [], showCaption = true }) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [state, setState] = useState<'idle' | 'listening' | 'processing'>('idle');
  const firstTooltipShown = useRef(false);
  const onHoldStart = () => setState('listening');
  const onHoldEnd = () => setState('processing');

  const caption = useMemo(() => (showCaption ? 'AI replies live…' : undefined), [showCaption]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {messages.map((m) => (
          <ChatBubble key={m.id} role={m.role} text={m.text} />
        ))}
      </ScrollView>
      {caption ? (
        <Text style={[g.bodySmall, { color: g.neutral500, textAlign: 'center', marginBottom: 8 }]}>
          {caption}
        </Text>
      ) : null}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center' }}>
        <MicButton state={state} onPressIn={onHoldStart} onPressOut={onHoldEnd} />
        {state === 'idle' && !firstTooltipShown.current ? (
          <Text style={[g.bodySmall, { color: g.neutral500, marginTop: 8 }]}>Hold to speak</Text>
        ) : null}
      </View>
    </View>
  );
};

export default ChatShell;



