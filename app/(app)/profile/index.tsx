import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, ScrollView, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import SimpleDropdown from '@/components/SimpleDropdown';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserProfile {
  // Basic Demographics
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  
  // Physical Characteristics
  height: string;
  weight: string;
  bodyType: string;
  
  // Medical History
  medicalConditions: string[];
  medications: string[];
  allergies: string[];
  familyHistory: string[];
  
  // Lifestyle Factors
  activityLevel: string;
  dietType: string;
  smokingStatus: string;
  alcoholConsumption: string;
  
  // Health Goals
  primaryHealthGoal: string;
  secondaryHealthGoals: string[];
  
  // Precision Medicine Factors
  geneticPredispositions: string[];
  environmentalFactors: string[];
  lifestylePreferences: string[];
}

const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const BODY_TYPE_OPTIONS = ['Ectomorph (naturally thin)', 'Mesomorph (muscular)', 'Endomorph (naturally curvy)', 'Not sure'];
const ACTIVITY_LEVEL_OPTIONS = ['Sedentary', 'Lightly active', 'Moderately active', 'Very active', 'Extremely active'];
const DIET_TYPE_OPTIONS = ['Standard', 'Vegetarian', 'Vegan', 'Keto', 'Mediterranean', 'Low-carb', 'Other'];
const SMOKING_STATUS_OPTIONS = ['Never', 'Former smoker', 'Current smoker'];
const ALCOHOL_OPTIONS = ['Never', 'Occasionally', 'Moderately', 'Regularly'];
const HEALTH_GOALS = [
  'Weight management',
  'Heart health',
  'Diabetes prevention',
  'Mental health',
  'Fitness improvement',
  'Chronic disease management',
  'Longevity',
  'Other'
];

export default function ProfileScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>({
    firstName: '',
    lastName: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    height: '',
    weight: '',
    bodyType: '',
    medicalConditions: [],
    medications: [],
    allergies: [],
    familyHistory: [],
    activityLevel: '',
    dietType: '',
    smokingStatus: '',
    alcoholConsumption: '',
    primaryHealthGoal: '',
    secondaryHealthGoals: [],
    geneticPredispositions: [],
    environmentalFactors: [],
    lifestylePreferences: []
  });

  const [isEditing, setIsEditing] = useState(false);
  const [tempTextInputs, setTempTextInputs] = useState<{[key: string]: string}>({});

  // Load profile on component mount
  useEffect(() => {
    loadProfile();
    
    // Also refresh profile context for AI use when component mounts
    const refreshProfileContext = async () => {
      try {
        const { profileBridge } = await import('@/lib/ProfileBridge');
        const profileContext = await profileBridge.refreshProfileContext();
        
        // Send profile context to Swift
        const { NativeModules } = await import('react-native');
        const SwiftScribeBridge = NativeModules.SwiftScribeBridge;
        if (SwiftScribeBridge && SwiftScribeBridge.setProfileContext) {
          await SwiftScribeBridge.setProfileContext(profileContext);
          console.log('Profile context refreshed and sent to Swift on profile screen mount');
        }
      } catch (error) {
        console.warn('Failed to refresh profile context on mount:', error);
      }
    };
    
    refreshProfileContext();
  }, []);

  const loadProfile = async () => {
    try {
      const stored = await AsyncStorage.getItem('user_profile');
      if (stored) {
        const parsedProfile = JSON.parse(stored);
        setProfile(parsedProfile);
        console.log('Profile loaded successfully:', parsedProfile);
      } else {
        console.log('No stored profile found');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const saveProfile = async () => {
    try {
      console.log('Saving profile:', profile);
      await AsyncStorage.setItem('user_profile', JSON.stringify(profile));
      console.log('Profile saved successfully to AsyncStorage');
      
      // Refresh profile context in the bridge for immediate AI use
      try {
        const { profileBridge } = await import('@/lib/ProfileBridge');
        const profileContext = await profileBridge.refreshProfileContext();
        
        // Send profile context to Swift immediately
        const { NativeModules } = await import('react-native');
        const SwiftScribeBridge = NativeModules.SwiftScribeBridge;
        if (SwiftScribeBridge && SwiftScribeBridge.setProfileContext) {
          await SwiftScribeBridge.setProfileContext(profileContext);
          console.log('Profile context sent to Swift for immediate AI use');
        }
      } catch (bridgeError) {
        console.warn('Failed to refresh profile context:', bridgeError);
      }
      
      Alert.alert('Success', 'Profile saved successfully!');
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    }
  };

  const updateProfile = (field: keyof UserProfile, value: any) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const addToArray = (field: keyof UserProfile, value: string) => {
    if (value.trim()) {
      setProfile(prev => ({
        ...prev,
        [field]: [...(prev[field] as string[]), value.trim()]
      }));
      setTempTextInputs(prev => ({ ...prev, [field]: '' }));
    }
  };

  const removeFromArray = (field: keyof UserProfile, index: number) => {
    setProfile(prev => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((_, i) => i !== index)
    }));
  };

  const renderTextInput = (label: string, field: keyof UserProfile, placeholder: string, keyboardType: 'default' | 'email-address' | 'numeric' = 'default') => (
    <View style={{ marginBottom: 16 }}>
      <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 8, fontWeight: '500' }]}>{label}</Text>
      <TextInput
        style={{
          backgroundColor: g.white,
          borderWidth: 1,
          borderColor: g.neutral300,
          borderRadius: 12,
          padding: 16,
          fontSize: 16,
          color: g.neutral700,
        }}
        placeholder={placeholder}
        placeholderTextColor={g.neutral400}
        value={profile[field] as string}
        onChangeText={(text) => updateProfile(field, text)}
        editable={isEditing}
        keyboardType={keyboardType}
      />
    </View>
  );

  const renderPicker = (label: string, field: keyof UserProfile, options: string[]) => (
    <SimpleDropdown
      label={label}
      selectedValue={profile[field] as string}
      onValueChange={(value) => updateProfile(field, value)}
      options={options}
      placeholder="Select..."
      enabled={isEditing}
    />
  );

  const renderArrayInput = (label: string, field: keyof UserProfile, placeholder: string) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 8, fontWeight: '500' }]}>{label}</Text>
      
      {/* Display existing items */}
      {(profile[field] as string[]).map((item, index) => (
        <View key={index} style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: g.neutral200,
          padding: 12,
          borderRadius: 8,
          marginBottom: 8,
        }}>
          <Text style={[g.bodySmall, { color: g.neutral700, flex: 1 }]}>{item}</Text>
          {isEditing && (
            <Pressable
              onPress={() => removeFromArray(field, index)}
              style={{
                padding: 4,
                borderRadius: 12,
                backgroundColor: g.neutral300,
              }}
            >
              <Ionicons name="close" size={16} color={g.neutral600} />
            </Pressable>
          )}
        </View>
      ))}
      
      {/* Add new item input */}
      {isEditing && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput
            style={{
              flex: 1,
              backgroundColor: g.white,
              borderWidth: 1,
              borderColor: g.neutral300,
              borderRadius: 12,
              padding: 12,
              fontSize: 16,
              color: g.neutral700,
            }}
            placeholder={placeholder}
            placeholderTextColor={g.neutral400}
            value={tempTextInputs[field] || ''}
            onChangeText={(text) => setTempTextInputs(prev => ({ ...prev, [field]: text }))}
            onSubmitEditing={() => addToArray(field, tempTextInputs[field] || '')}
          />
          <Pressable
            onPress={() => addToArray(field, tempTextInputs[field] || '')}
            style={{
              backgroundColor: g.primaryBlue,
              padding: 12,
              borderRadius: 12,
            }}
          >
            <Ionicons name="add" size={20} color={g.white} />
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: g.neutral150 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <TopBar title="Health Profile" showBackButton={true} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 120 }}>
        {/* Header with Edit/Save buttons */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={[g.titleXSmall, { color: g.neutral700 }]}>
              {isEditing ? 'Edit Profile' : 'Health Profile'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => isEditing ? saveProfile() : setIsEditing(true)}
                style={{
                  backgroundColor: isEditing ? g.editGreen : g.primaryBlue,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                }}
              >
                <Text style={[g.bodySmall, { color: g.white, fontWeight: '500' }]}>
                  {isEditing ? 'Save' : 'Edit'}
                </Text>
              </Pressable>
              
              {isEditing && (
                <Pressable
                  onPress={async () => {
                    try {
                      const { profileBridge } = await import('@/lib/ProfileBridge');
                      const context = await profileBridge.loadProfileContext();
                      Alert.alert('Profile Context Preview', context.substring(0, 300) + '...');
                    } catch (error) {
                      Alert.alert('Error', 'Failed to load profile context');
                    }
                  }}
                  style={{
                    backgroundColor: g.neutral200,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                  }}
                >
                  <Text style={[g.bodySmall, { color: g.neutral700, fontWeight: '500' }]}>
                    Test
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
          
          <Text style={[g.bodySmall, { color: g.neutral500, lineHeight: 20 }]}>
            This profile helps provide personalized health insights and AI responses based on your unique characteristics and health goals.
          </Text>
        </Card>

        {/* Basic Demographics */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 16 }]}>Basic Information</Text>
          
          {renderTextInput('First Name', 'firstName', 'Enter your first name')}
          {renderTextInput('Last Name', 'lastName', 'Enter your last name')}
          {renderTextInput('Email', 'email', 'Enter your email address', 'email-address')}
          {renderTextInput('Date of Birth', 'dateOfBirth', 'YYYY-MM-DD')}
          {renderPicker('Gender', 'gender', GENDER_OPTIONS)}
        </Card>

        {/* Physical Characteristics */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 16 }]}>Physical Characteristics</Text>
          
          {renderTextInput('Height (cm)', 'height', 'e.g., 175', 'numeric')}
          {renderTextInput('Weight (kg)', 'weight', 'e.g., 70', 'numeric')}
          {renderPicker('Body Type', 'bodyType', BODY_TYPE_OPTIONS)}
        </Card>

        {/* Medical History */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 16 }]}>Medical History</Text>
          
          {renderArrayInput('Medical Conditions', 'medicalConditions', 'Add a condition')}
          {renderArrayInput('Current Medications', 'medications', 'Add a medication')}
          {renderArrayInput('Allergies', 'allergies', 'Add an allergy')}
          {renderArrayInput('Family History', 'familyHistory', 'Add family medical history')}
        </Card>

        {/* Lifestyle Factors */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 16 }]}>Lifestyle Factors</Text>
          
          {renderPicker('Activity Level', 'activityLevel', ACTIVITY_LEVEL_OPTIONS)}
          {renderPicker('Diet Type', 'dietType', DIET_TYPE_OPTIONS)}
          {renderPicker('Smoking Status', 'smokingStatus', SMOKING_STATUS_OPTIONS)}
          {renderPicker('Alcohol Consumption', 'alcoholConsumption', ALCOHOL_OPTIONS)}
        </Card>

        {/* Health Goals */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 16 }]}>Health Goals</Text>
          
          {renderPicker('Primary Health Goal', 'primaryHealthGoal', HEALTH_GOALS)}
          {renderArrayInput('Secondary Health Goals', 'secondaryHealthGoals', 'Add a secondary goal')}
        </Card>

        {/* Precision Medicine Factors */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 16 }]}>Precision Medicine Factors</Text>
          
          {renderArrayInput('Genetic Predispositions', 'geneticPredispositions', 'Add genetic predisposition')}
          {renderArrayInput('Environmental Factors', 'environmentalFactors', 'Add environmental factor')}
          {renderArrayInput('Lifestyle Preferences', 'lifestylePreferences', 'Add lifestyle preference')}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}