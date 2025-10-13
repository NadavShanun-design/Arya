import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, Alert, KeyboardAvoidingView, Platform, Animated, Dimensions, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import { useAuthContext } from '@/providers/AuthProvider';
import { authService } from '@/lib/auth';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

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

const { width, height } = Dimensions.get('window');

const HEALTH_GOALS = [
  { text: 'Manage chronic conditions', emoji: '🏥' },
  { text: 'Improve fitness', emoji: '💪' },
  { text: 'Weight management', emoji: '⚖️' },
  { text: 'Better sleep', emoji: '😴' },
  { text: 'Stress reduction', emoji: '🧘' },
  { text: 'Nutrition optimization', emoji: '🥗' },
  { text: 'Heart health', emoji: '❤️' },
  { text: 'Mental wellness', emoji: '🧠' },
];

const GENDER_OPTIONS = [
  { text: 'Male', emoji: '👨' },
  { text: 'Female', emoji: '👩' },
  { text: 'Non-binary', emoji: '🧑' },
  { text: 'Prefer not to say', emoji: '🤐' }
];

const BODY_TYPE_OPTIONS = [
  { text: 'Ectomorph', emoji: '🏃', description: 'Lean & tall' },
  { text: 'Mesomorph', emoji: '🏋️', description: 'Athletic build' },
  { text: 'Endomorph', emoji: '🏃‍♂️', description: 'Stocky build' },
  { text: 'Not sure', emoji: '❓', description: 'Not sure' }
];

const ACTIVITY_LEVELS = [
  { text: 'Sedentary', emoji: '🛋️', description: 'Little to no exercise' },
  { text: 'Lightly active', emoji: '🚶', description: 'Light exercise 1-3 days/week' },
  { text: 'Moderately active', emoji: '🏃', description: 'Moderate exercise 3-5 days/week' },
  { text: 'Very active', emoji: '🏋️', description: 'Heavy exercise 6-7 days/week' },
  { text: 'Extremely active', emoji: '🔥', description: 'Very heavy exercise, physical job' }
];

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

  // Animation values
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(50);
  const scaleAnim = new Animated.Value(0.9);

  const steps = [
    { 
      title: 'Personal Information', 
      subtitle: 'Let\'s get to know you better', 
      emoji: '👋',
      description: 'Tell us about yourself'
    },
    { 
      title: 'Physical Measurements', 
      subtitle: 'Help us understand your body', 
      emoji: '📏',
      description: 'Your body composition'
    },
    { 
      title: 'Health Goals', 
      subtitle: 'What do you want to achieve?', 
      emoji: '🎯',
      description: 'Your wellness journey'
    },
    { 
      title: 'Lifestyle', 
      subtitle: 'Your activity and preferences', 
      emoji: '🏃‍♀️',
      description: 'Your daily routine'
    },
  ];

  // Animation on step change
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentStep]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      // Reset animations before next step
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.9);
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      // Reset animations before previous step
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.9);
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

  // Custom Input Component
  const CustomInput = ({ label, value, onChangeText, placeholder, keyboardType = 'default', icon, style }: any) => (
    <View style={[{ marginBottom: 20 }, style]}>
      <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 12, fontWeight: '500' }]}>
        {icon} {label}
      </Text>
      <View style={{
        backgroundColor: g.neutral150,
        borderRadius: 16,
        paddingHorizontal: 20,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: g.neutral200,
      }}>
        <TextInput
          style={[g.bodyMedium, { color: g.neutral700, flex: 1, fontSize: 16 }]}
          placeholder={placeholder}
          placeholderTextColor={g.neutral500}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
    </View>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Personal Information
        return (
          <Animated.View style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
          }}>
            <CustomInput
              label="Full Name"
              icon="👤"
              value={onboardingData.name}
              onChangeText={(text) => setOnboardingData(prev => ({ ...prev, name: text }))}
              placeholder="Enter your full name"
            />
            
            <CustomInput
              label="Age"
              icon="🎂"
              value={onboardingData.age}
              onChangeText={(text) => setOnboardingData(prev => ({ ...prev, age: text }))}
              placeholder="25"
              keyboardType="numeric"
            />

            <View>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 16, fontWeight: '500' }]}>
                👥 Gender Identity
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {GENDER_OPTIONS.map((option) => (
                  <Pressable
                    key={option.text}
                    onPress={() => setOnboardingData(prev => ({ ...prev, gender: option.text }))}
                    style={{
                      backgroundColor: onboardingData.gender === option.text ? g.primaryBlue : g.neutral200,
                      paddingHorizontal: 20,
                      paddingVertical: 16,
                      borderRadius: 20,
                      flexDirection: 'row',
                      alignItems: 'center',
                      minWidth: 120,
                      borderWidth: 2,
                      borderColor: onboardingData.gender === option.text ? g.primaryBlue : 'transparent',
                      shadowColor: onboardingData.gender === option.text ? g.primaryBlue : 'transparent',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.2,
                      shadowRadius: 8,
                      elevation: onboardingData.gender === option.text ? 4 : 0,
                    }}
                  >
                    <Text style={{ fontSize: 20, marginRight: 8 }}>{option.emoji}</Text>
                    <Text style={[g.bodyMedium, { 
                      color: onboardingData.gender === option.text ? g.white : g.neutral700,
                      fontWeight: '600'
                    }]}>
                      {option.text}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </Animated.View>
        );

      case 1: // Physical Measurements
        return (
          <Animated.View style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
          }}>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <CustomInput
                label="Height"
                icon="📏"
                value={onboardingData.height}
                onChangeText={(text) => setOnboardingData(prev => ({ ...prev, height: text }))}
                placeholder="175 cm"
                keyboardType="numeric"
                style={{ flex: 1 }}
              />
              <CustomInput
                label="Weight"
                icon="⚖️"
                value={onboardingData.weight}
                onChangeText={(text) => setOnboardingData(prev => ({ ...prev, weight: text }))}
                placeholder="70 kg"
                keyboardType="numeric"
                style={{ flex: 1 }}
              />
            </View>

            <View>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 16, fontWeight: '500' }]}>
                🏃‍♂️ Body Type
              </Text>
              <View style={{ gap: 12 }}>
                {BODY_TYPE_OPTIONS.map((option) => (
                  <Pressable
                    key={option.text}
                    onPress={() => setOnboardingData(prev => ({ ...prev, bodyType: option.text }))}
                    style={{
                      backgroundColor: onboardingData.bodyType === option.text ? g.primaryBlue : g.neutral200,
                      padding: 20,
                      borderRadius: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderWidth: 2,
                      borderColor: onboardingData.bodyType === option.text ? g.primaryBlue : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 24, marginRight: 16 }}>{option.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[g.bodyMedium, { 
                        color: onboardingData.bodyType === option.text ? g.white : g.neutral700,
                        fontWeight: '600',
                        marginBottom: 4
                      }]}>
                        {option.text}
                      </Text>
                      <Text style={[g.bodySmall, { 
                        color: onboardingData.bodyType === option.text ? g.white : g.neutral500,
                        opacity: 0.8
                      }]}>
                        {option.description}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          </Animated.View>
        );

      case 2: // Health Goals
        return (
          <Animated.View style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
          }}>
            <Text style={[g.bodyMedium, { color: g.neutral600, marginBottom: 20, textAlign: 'center' }]}>
              Select all that apply to you:
            </Text>
            
            <View style={{ gap: 12 }}>
              {HEALTH_GOALS.map((goal) => (
                <Pressable
                  key={goal.text}
                  onPress={() => toggleHealthGoal(goal.text)}
                  style={{
                    backgroundColor: onboardingData.healthGoals.includes(goal.text) ? g.primaryBlue : g.neutral200,
                    padding: 20,
                    borderRadius: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 2,
                    borderColor: onboardingData.healthGoals.includes(goal.text) ? g.primaryBlue : 'transparent',
                    shadowColor: onboardingData.healthGoals.includes(goal.text) ? g.primaryBlue : 'transparent',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.2,
                    shadowRadius: 8,
                    elevation: onboardingData.healthGoals.includes(goal.text) ? 4 : 0,
                  }}
                >
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: onboardingData.healthGoals.includes(goal.text) ? g.white : g.neutral400,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 16,
                  }}>
                    {onboardingData.healthGoals.includes(goal.text) ? (
                      <Ionicons name="checkmark" size={20} color={g.primaryBlue} />
                    ) : (
                      <Text style={{ fontSize: 16 }}>{goal.emoji}</Text>
                    )}
                  </View>
                  <Text style={[g.bodyMedium, { 
                    color: onboardingData.healthGoals.includes(goal.text) ? g.white : g.neutral700,
                    flex: 1,
                    fontWeight: '500'
                  }]}>
                    {goal.text}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        );

      case 3: // Lifestyle
        return (
          <Animated.View style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
          }}>
            <View>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 16, fontWeight: '500' }]}>
                🏃‍♀️ Activity Level
              </Text>
              <View style={{ gap: 12 }}>
                {ACTIVITY_LEVELS.map((level) => (
                  <Pressable
                    key={level.text}
                    onPress={() => setOnboardingData(prev => ({ ...prev, activityLevel: level.text }))}
                    style={{
                      backgroundColor: onboardingData.activityLevel === level.text ? g.primaryBlue : g.neutral200,
                      padding: 20,
                      borderRadius: 16,
                      borderWidth: 2,
                      borderColor: onboardingData.activityLevel === level.text ? g.primaryBlue : 'transparent',
                      shadowColor: onboardingData.activityLevel === level.text ? g.primaryBlue : 'transparent',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.2,
                      shadowRadius: 8,
                      elevation: onboardingData.activityLevel === level.text ? 4 : 0,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 24, marginRight: 16 }}>{level.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[g.bodyMedium, { 
                          color: onboardingData.activityLevel === level.text ? g.white : g.neutral700,
                          fontWeight: '600',
                          marginBottom: 4
                        }]}>
                          {level.text}
                        </Text>
                        <Text style={[g.bodySmall, { 
                          color: onboardingData.activityLevel === level.text ? g.white : g.neutral500,
                          opacity: 0.8
                        }]}>
                          {level.description}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          </Animated.View>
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
      style={{ flex: 1, backgroundColor: g.white }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={[g.white, g.neutral150]}
        style={{ flex: 1 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Header */}
        <View style={{ 
          paddingHorizontal: 24, 
          paddingTop: height * 0.06,
          paddingBottom: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          {currentStep > 0 ? (
            <Pressable
              onPress={handleBack}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: g.neutral200,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: g.neutral800,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
              }}
            >
              <Ionicons name="arrow-back" size={24} color={g.neutral700} />
            </Pressable>
          ) : (
            <View style={{ width: 44 }} />
          )}
          
          <Text style={[g.bodySmall, { 
            color: g.primaryBlue, 
            fontWeight: '600',
            backgroundColor: g.neutral200,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 20
          }]}>
            {currentStep + 1} of {steps.length}
          </Text>
        </View>

        <ScrollView 
          contentContainerStyle={{ 
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingBottom: 100 
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Step Header */}
          <Animated.View style={{
            alignItems: 'center',
            marginBottom: 40,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: g.primaryBlue,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
              shadowColor: g.primaryBlue,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 16,
              elevation: 8,
            }}>
              <Text style={{ fontSize: 36 }}>{steps[currentStep].emoji}</Text>
            </View>
            
            <Text style={[g.titleLarge, { 
              color: g.neutral800, 
              textAlign: 'center', 
              marginBottom: 8,
              fontWeight: '700'
            }]}>
              {steps[currentStep].title}
            </Text>
            <Text style={[g.bodyMedium, { 
              color: g.neutral600, 
              textAlign: 'center',
              lineHeight: 24,
              maxWidth: width * 0.8
            }]}>
              {steps[currentStep].subtitle}
            </Text>
          </Animated.View>

          {/* Progress Bar */}
          <Animated.View style={{
            marginBottom: 32,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <View style={{ 
              flexDirection: 'row', 
              gap: 8,
              paddingHorizontal: 4
            }}>
              {steps.map((_, index) => (
                <View
                  key={index}
                  style={{
                    flex: 1,
                    height: 6,
                    backgroundColor: index <= currentStep ? g.primaryBlue : g.neutral300,
                    borderRadius: 3,
                    shadowColor: index <= currentStep ? g.primaryBlue : 'transparent',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.2,
                    shadowRadius: 4,
                    elevation: index <= currentStep ? 2 : 0,
                  }}
                />
              ))}
            </View>
          </Animated.View>

          {/* Step Content */}
          <Animated.View style={{
            backgroundColor: g.white,
            borderRadius: 24,
            padding: 32,
            marginBottom: 32,
            shadowColor: g.neutral800,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 20,
            elevation: 8,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            {renderStepContent()}
          </Animated.View>

          {/* Navigation */}
          <Animated.View style={{ 
            flexDirection: 'row', 
            gap: 16,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            {currentStep > 0 && (
              <Pressable
                onPress={handleBack}
                style={{
                  flex: 1,
                  backgroundColor: g.neutral200,
                  paddingVertical: 18,
                  borderRadius: 16,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: g.neutral300,
                }}
              >
                <Text style={[g.labelLarge, { 
                  color: g.neutral700, 
                  fontWeight: '600',
                  fontSize: 16
                }]}>
                  ← Back
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={handleNext}
              disabled={!canProceed() || isLoading}
              style={{
                flex: currentStep > 0 ? 2 : 1,
                backgroundColor: canProceed() && !isLoading ? g.primaryBlue : g.neutral300,
                paddingVertical: 18,
                borderRadius: 16,
                alignItems: 'center',
                shadowColor: canProceed() && !isLoading ? g.primaryBlue : 'transparent',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: canProceed() && !isLoading ? 4 : 0,
              }}
            >
              <Text style={[g.labelLarge, { 
                color: canProceed() && !isLoading ? g.white : g.neutral500, 
                fontWeight: '600',
                fontSize: 16
              }]}>
                {isLoading ? '⏳ Processing...' : 
                 currentStep === steps.length - 1 ? '✨ Complete Setup' : 
                 'Next →'}
              </Text>
            </Pressable>
          </Animated.View>

          {/* Skip Option */}
          <Animated.View style={{ 
            alignItems: 'center', 
            marginTop: 32,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Pressable
              onPress={() => router.replace('/(app)/(tabs)/home')}
              style={{ 
                paddingVertical: 16,
                paddingHorizontal: 24,
                borderRadius: 12,
                backgroundColor: g.neutral150,
                borderWidth: 1,
                borderColor: g.neutral300,
              }}
            >
              <Text style={[g.bodyMedium, { 
                color: g.neutral500,
                fontWeight: '500'
              }]}>
                Skip for now
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}
