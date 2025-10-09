import React, { useState } from 'react';
import { TextInput, View, Text, Pressable } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { Ionicons } from '@expo/vector-icons';

type InputProps = {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  error?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
};

export const Input: React.FC<InputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry,
  keyboardType,
}) => {
  const { colors: g } = useTheme();
  const [hidden, setHidden] = useState<boolean>(!!secureTextEntry);

  return (
    <View style={{ gap: 8 }}>
      {label ? (
        <Text style={[g.bodySmall, { color: g.neutral500 }]}>{label}</Text>
      ) : null}
      <View
        style={{
          borderRadius: 50,
          backgroundColor: error ? g.error : g.neutral150,
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TextInput
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          style={[g.bodyMedium, { flex: 1 }]}
          placeholderTextColor={g.neutral400}
        />
        {secureTextEntry ? (
          <Pressable onPress={() => setHidden((s) => !s)} hitSlop={8}>
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={g.neutral500}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={[g.bodySmall, { color: g.severityRed }]}>{error}</Text>
      ) : null}
    </View>
  );
};

export default Input;



