import React, { useState } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { Ionicons } from '@expo/vector-icons';

interface SimpleDropdownProps {
  selectedValue: string;
  onValueChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  enabled?: boolean;
  label?: string;
}

export const SimpleDropdown: React.FC<SimpleDropdownProps> = ({
  selectedValue,
  onValueChange,
  options,
  placeholder = "Select...",
  enabled = true,
  label
}) => {
  const { colors: g } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [rotation] = useState(new Animated.Value(0));

  const toggleDropdown = () => {
    if (!enabled) return;
    
    const toValue = isOpen ? 0 : 1;
    Animated.timing(rotation, {
      toValue,
      duration: 200,
      useNativeDriver: true,
    }).start();
    
    setIsOpen(!isOpen);
  };

  const selectOption = (option: string) => {
    onValueChange(option);
    setIsOpen(false);
    Animated.timing(rotation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const rotateInterpolate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const displayValue = selectedValue || placeholder;

  return (
    <View style={{ marginBottom: 16 }}>
      {label && (
        <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 8, fontWeight: '500' }]}>
          {label}
        </Text>
      )}
      
      {/* Main dropdown button */}
      <Pressable
        onPress={toggleDropdown}
        style={{
          backgroundColor: g.white,
          borderWidth: 1,
          borderColor: g.neutral300,
          borderRadius: 12,
          padding: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: enabled ? 1 : 0.6,
        }}
      >
        <Text style={[
          g.bodyMedium, 
          { 
            color: selectedValue ? g.neutral700 : g.neutral400,
            flex: 1 
          }
        ]}>
          {displayValue}
        </Text>
        <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
          <Ionicons name="chevron-down" size={20} color={g.neutral500} />
        </Animated.View>
      </Pressable>

      {/* Options list - appears below the button */}
      {isOpen && (
        <View style={{
          backgroundColor: g.white,
          borderWidth: 1,
          borderColor: g.neutral300,
          borderTopWidth: 0,
          borderBottomLeftRadius: 12,
          borderBottomRightRadius: 12,
          marginTop: -1, // Connect to the button above
          maxHeight: 200,
          shadowColor: g.neutral800,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}>
          {options.map((option, index) => (
            <Pressable
              key={index}
              onPress={() => selectOption(option)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: index < options.length - 1 ? 1 : 0,
                borderBottomColor: g.neutral200,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: selectedValue === option ? g.neutral150 : 'transparent',
              }}
            >
              <Text style={[
                g.bodyMedium, 
                { 
                  color: g.neutral700,
                  flex: 1,
                  fontWeight: selectedValue === option ? '500' : '400'
                }
              ]}>
                {option}
              </Text>
              {selectedValue === option && (
                <Ionicons name="checkmark" size={18} color={g.primaryBlue} />
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
};

export default SimpleDropdown;

