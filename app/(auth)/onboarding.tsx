import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import { useAuthContext } from '@/providers/AuthProvider';
import { authService } from '@/lib/auth';
import { Ionicons } from '@expo/vector-icons';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import Input from '@/components/Input';
import Button from '@/components/Button';

interface OnboardingData {
  name: string;
  age: string;
  height: string;
  weight: string;
  healthGoals: string[];
  gender: string;
  bodyType: string;
  activityLevel: string;
}

const HEALTH_GOALS = [
  'Manage chronic conditions',
  'Improve fitness',
  'Weight management',
  'Better sleep',
  'Stress reduction',
  'Nutrition optimization',
  'Heart health',
  'Mental wellness',
];

const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const BODY_TYPE_OPTIONS = ['Ectomorph', 'Mesomorph', 'Endomorph', 'Not sure'];
const ACTIVITY_LEVELS = ['Sedentary', 'Lightly active', 'Moderately active', 'Very active', 'Extremely active'];

export default function OnboardingScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const { user, refreshUserProfile } = useAuthContext();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    name: '',
    age: '',
    height: '',
    weight: '',
    healthGoals: [],
    gender: '',
    bodyType: '',
    activityLevel: '',
  });

  const steps = [
    { title: 'Personal Information', subtitle: 'Tell us about yourself' },
    { title: 'Physical Measurements', subtitle: 'Help us understand your body' },
    { title: 'Health Goals', subtitle: 'What do you want to achieve?' },
    { title: 'Lifestyle', subtitle: 'Your activity and preferences' },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    if (!user) {
      Alert.alert('Error', 'User not found. Please sign in again.');
      return;
    }

    setIsLoading(true);
    try {
      // Update user profile in Supabase
      const profileData = {
        name: onboardingData.name,
        age: onboardingData.age ? parseInt(onboardingData.age) : undefined,
        height: onboardingData.height ? parseFloat(onboardingData.height) : undefined,
        weight: onboardingData.weight ? parseFloat(onboardingData.weight) : undefined,
        healthGoals: onboardingData.healthGoals,
        gender: onboardingData.gender,
        bodyType: onboardingData.bodyType,
        activityLevel: onboardingData.activityLevel,
      };

      await authService.updateUserProfile(user.id, profileData);
      
      // Refresh the user profile in context
      await refreshUserProfile();
      
      // Navigate to home
      router.replace('/(app)/(tabs)/home');
    } catch (error) {
      console.error('Error completing onboarding:', error);
      Alert.alert('Error', 'Failed to save your information. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleHealthGoal = (goal: string) => {
    setOnboardingData(prev => ({
      ...prev,
      healthGoals: prev.healthGoals.includes(goal)
        ? prev.healthGoals.filter(g => g !== goal)
        : [...prev.healthGoals, goal]
    }));
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Personal Information
        return (
          <View style={{ gap: 20 }}>
            <Input
              label="Full Name"
              value={onboardingData.name}
              onChangeText={(text) => setOnboardingData(prev => ({ ...prev, name: text }))}
              placeholder="Enter your full name"
              icon="person-outline"
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Input
                label="Age"
                value={onboardingData.age}
                onChangeText={(text) => setOnboardingData(prev => ({ ...prev, age: text }))}
                placeholder="25"
                keyboardType="numeric"
                style={{ flex: 1 }}
                icon="calendar-outline"
              />
            </View>

            <View>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 12 }]}>Gender</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {GENDER_OPTIONS.map((option) => (
                  <Pressable
                    key={option}
                    onPress={() => setOnboardingData(prev => ({ ...prev, gender: option }))}
                    style={{
                      backgroundColor: onboardingData.gender === option ? g.primaryBlue : g.neutral200,
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 20,
                    }}
                  >
                    <Text style={[g.bodySmall, { 
                      color: onboardingData.gender === option ? g.black : g.neutral600,
                      fontWeight: '500'
                    }]}>
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        );

      case 1: // Physical Measurements
        return (
          <View style={{ gap: 20 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Input
                label="Height (cm)"
                value={onboardingData.height}
                onChangeText={(text) => setOnboardingData(prev => ({ ...prev, height: text }))}
                placeholder="175"
                keyboardType="numeric"
                style={{ flex: 1 }}
                icon="resize-outline"
              />
              <Input
                label="Weight (kg)"
                value={onboardingData.weight}
                onChangeText={(text) => setOnboardingData(prev => ({ ...prev, weight: text }))}
                placeholder="70"
                keyboardType="numeric"
                style={{ flex: 1 }}
                icon="fitness-outline"
              />
            </View>

            <View>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 12 }]}>Body Type</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {BODY_TYPE_OPTIONS.map((option) => (
                  <Pressable
                    key={option}
                    onPress={() => setOnboardingData(prev => ({ ...prev, bodyType: option }))}
                    style={{
                      backgroundColor: onboardingData.bodyType === option ? g.primaryBlue : g.neutral200,
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 20,
                    }}
                  >
                    <Text style={[g.bodySmall, { 
                      color: onboardingData.bodyType === option ? g.black : g.neutral600,
                      fontWeight: '500'
                    }]}>
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        );

      case 2: // Health Goals
        return (
          <View style={{ gap: 20 }}>
            <Text style={[g.bodyMedium, { color: g.neutral600 }]}>
              Select all that apply to you:
            </Text>
            
            <View style={{ gap: 12 }}>
              {HEALTH_GOALS.map((goal) => (
                <Pressable
                  key={goal}
                  onPress={() => toggleHealthGoal(goal)}
                  style={{
                    backgroundColor: onboardingData.healthGoals.includes(goal) ? g.primaryBlue : g.neutral200,
                    padding: 16,
                    borderRadius: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <View style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: onboardingData.healthGoals.includes(goal) ? g.black : g.neutral400,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    {onboardingData.healthGoals.includes(goal) && (
                      <Ionicons name="checkmark" size={16} color={g.primaryBlue} />
                    )}
                  </View>
                  <Text style={[g.bodyMedium, { 
                    color: onboardingData.healthGoals.includes(goal) ? g.black : g.neutral700,
                    flex: 1
                  }]}>
                    {goal}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        );

      case 3: // Lifestyle
        return (
          <View style={{ gap: 20 }}>
            <View>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 12 }]}>Activity Level</Text>
              <View style={{ gap: 8 }}>
                {ACTIVITY_LEVELS.map((level) => (
                  <Pressable
                    key={level}
                    onPress={() => setOnboardingData(prev => ({ ...prev, activityLevel: level }))}
                    style={{
                      backgroundColor: onboardingData.activityLevel === level ? g.primaryBlue : g.neutral200,
                      padding: 16,
                      borderRadius: 12,
                    }}
                  >
                    <Text style={[g.bodyMedium, { 
                      color: onboardingData.activityLevel === level ? g.black : g.neutral700,
                      fontWeight: '500'
                    }]}>
                      {level}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return onboardingData.name.trim().length > 0 && onboardingData.gender.length > 0;
      case 1:
        return true; // Height and weight are optional
      case 2:
        return onboardingData.healthGoals.length > 0;
      case 3:
        return onboardingData.activityLevel.length > 0;
      default:
        return false;
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: g.neutral150 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <TopBar title="Welcome!" showBackButton={currentStep > 0} onBackPress={handleBack} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 100 }}>
        {/* Progress */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <View>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>
                {steps[currentStep].title}
              </Text>
              <Text style={[g.bodySmall, { color: g.neutral500 }]}>
                {steps[currentStep].subtitle}
              </Text>
            </View>
            <Text style={[g.bodySmall, { color: g.primaryBlue, fontWeight: '500' }]}>
              {currentStep + 1} of {steps.length}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {steps.map((_, index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  height: 4,
                  backgroundColor: index <= currentStep ? g.primaryBlue : g.neutral300,
                  borderRadius: 2,
                }}
              />
            ))}
          </View>
        </Card>

        {/* Step Content */}
        <Card>
          {renderStepContent()}
        </Card>

        {/* Navigation */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {currentStep > 0 && (
            <Button
              title="Back"
              onPress={handleBack}
              variant="secondary"
              style={{ flex: 1 }}
            />
          )}
          <Button
            title={currentStep === steps.length - 1 ? 'Complete Setup' : 'Next'}
            onPress={handleNext}
            disabled={!canProceed() || isLoading}
            loading={isLoading}
            style={{ flex: 2 }}
          />
        </View>

        {/* Skip Option */}
        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <Pressable
            onPress={() => router.replace('/(app)/(tabs)/home')}
            style={{ padding: 12 }}
          >
            <Text style={[g.bodyMedium, { color: g.neutral500 }]}>
              Skip for now
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
