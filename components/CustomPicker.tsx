import React, { useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView, Platform } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { Ionicons } from '@expo/vector-icons';

interface CustomPickerProps {
  selectedValue: string;
  onValueChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  enabled?: boolean;
  label?: string;
}

export const CustomPicker: React.FC<CustomPickerProps> = ({
  selectedValue,
  onValueChange,
  options,
  placeholder = "Select...",
  enabled = true,
  label
}) => {
  const { colors: g } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const handleSelect = (value: string) => {
    onValueChange(value);
    setModalVisible(false);
  };

  const displayValue = selectedValue || placeholder;

  return (
    <View style={{ marginBottom: 16 }}>
      {label && (
        <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 8, fontWeight: '500' }]}>
          {label}
        </Text>
      )}
      
      <Pressable
        onPress={() => {
          console.log('Picker pressed, enabled:', enabled);
          if (enabled) {
            console.log('Opening modal with options:', options);
            setModalVisible(true);
          }
        }}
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
        <Ionicons 
          name="chevron-down" 
          size={20} 
          color={g.neutral500} 
        />
      </Pressable>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          console.log('Modal close requested');
          setModalVisible(false);
        }}
        onShow={() => console.log('Modal shown')}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
          }}
          onPress={() => setModalVisible(false)}
        >
          <Pressable
            style={{
              backgroundColor: g.white,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              maxHeight: '50%',
              paddingTop: 20,
              paddingBottom: Platform.OS === 'ios' ? 40 : 20,
            }}
            onPress={() => {}} // Prevent backdrop close when touching modal content
          >
            {/* Header */}
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 20,
              paddingBottom: 16,
              borderBottomWidth: 1,
              borderBottomColor: g.neutral200,
            }}>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>
                {label || 'Select Option'}
              </Text>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={{
                  padding: 8,
                  borderRadius: 16,
                  backgroundColor: g.neutral200,
                }}
              >
                <Ionicons name="close" size={20} color={g.neutral600} />
              </Pressable>
            </View>

            {/* Options */}
            <ScrollView style={{ flex: 1 }}>
              {options.map((option, index) => (
                <Pressable
                  key={index}
                  onPress={() => handleSelect(option)}
                  style={{
                    paddingHorizontal: 20,
                    paddingVertical: 16,
                    borderBottomWidth: index < options.length - 1 ? 1 : 0,
                    borderBottomColor: g.neutral200,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={[
                    g.bodyMedium, 
                    { 
                      color: g.neutral700,
                      flex: 1 
                    }
                  ]}>
                    {option}
                  </Text>
                  {selectedValue === option && (
                    <Ionicons name="checkmark" size={20} color={g.primaryBlue} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default CustomPicker;
