import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView, TextInput, Animated, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const { user, loading, signIn, signUp, signInAsGuest, isGuest } = useSupabaseAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Animation values
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(50);
  const scaleAnim = new Animated.Value(0.9);

  // Animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Redirect if already signed in
  useEffect(() => {
    if (user && !loading) {
      router.replace('/(app)/(tabs)/home');
    }
  }, [user, loading]);

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await signIn(email, password);
      
      if (error) {
        Alert.alert('Sign In Error', error.message);
      } else if (data.user) {
        Alert.alert('Success', 'Signed in successfully!');
        router.replace('/(app)/(tabs)/home');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Sign in failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await signUp(email, password);
      
      if (error) {
        Alert.alert('Sign Up Error', error.message);
      } else if (data.user) {
        Alert.alert(
          'Account Created', 
          'Please check your email and verify your account before signing in.'
        );
        setIsSignUp(false); // Switch back to sign in
        setEmail('');
        setPassword('');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Sign up failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    try {
      await signInAsGuest();
      Alert.alert('Welcome!', 'You are now signed in as a guest user.');
      router.replace('/(app)/(tabs)/home');
    } catch (error) {
      Alert.alert('Error', 'Failed to sign in as guest');
    }
  };

  const handleSubmit = () => {
    if (isSignUp) {
      handleSignUp();
    } else {
      handleSignIn();
    }
  };

  if (loading) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: g.white 
      }}>
        <Animated.View style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }]
        }}>
          <View style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: g.primaryBlue,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
          }}>
            <Ionicons name="heart" size={30} color={g.white} />
          </View>
          <Text style={[g.bodyMedium, { color: g.neutral600, textAlign: 'center' }]}>
            Loading Arya...
          </Text>
        </Animated.View>
      </View>
    );
  }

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
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flex: 1, paddingHorizontal: 24 }}>
            {/* Header Section */}
            <Animated.View style={{
              alignItems: 'center',
              paddingTop: height * 0.08,
              paddingBottom: 40,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }}>
              {/* Animated Logo */}
              <Animated.View style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: g.primaryBlue,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 24,
                shadowColor: g.primaryBlue,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 8,
                transform: [{ scale: scaleAnim }]
              }}>
                <Text style={{ fontSize: 40 }}>🫀</Text>
              </Animated.View>
              
              <Text style={[g.titleLarge, { 
                color: g.neutral800, 
                textAlign: 'center', 
                marginBottom: 8,
                fontWeight: '700'
              }]}>
                Welcome to Arya
              </Text>
              <Text style={[g.bodyMedium, { 
                color: g.neutral600, 
                textAlign: 'center',
                lineHeight: 24,
                maxWidth: width * 0.8
              }]}>
                Your intelligent medical conversation companion 🩺
              </Text>
            </Animated.View>

            {/* Auth Form */}
            <Animated.View style={{
              backgroundColor: g.white,
              borderRadius: 24,
              padding: 32,
              marginBottom: 24,
              shadowColor: g.neutral800,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 20,
              elevation: 8,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }}>
              <View style={{ alignItems: 'center', marginBottom: 32 }}>
                <Text style={[g.titleMedium, { 
                  color: g.neutral800, 
                  textAlign: 'center', 
                  fontWeight: '600',
                  marginBottom: 8
                }]}>
                  {isSignUp ? '✨ Create Your Account' : '🔐 Sign In'}
                </Text>
                <Text style={[g.bodySmall, { color: g.neutral500, textAlign: 'center' }]}>
                  {isSignUp ? 'Join the future of healthcare' : 'Welcome back to Arya'}
                </Text>
              </View>

              {/* Email Input */}
              <View style={{ marginBottom: 20 }}>
                <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 12, fontWeight: '500' }]}>
                  📧 Email Address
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
                  <Ionicons name="mail-outline" size={20} color={g.neutral500} style={{ marginRight: 12 }} />
                  <TextInput
                    style={[g.bodyMedium, { color: g.neutral700, flex: 1, fontSize: 16 }]}
                    placeholder="Enter your email"
                    placeholderTextColor={g.neutral500}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={{ marginBottom: 32 }}>
                <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 12, fontWeight: '500' }]}>
                  🔒 Password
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
                  <Ionicons name="lock-closed-outline" size={20} color={g.neutral500} style={{ marginRight: 12 }} />
                  <TextInput
                    style={[g.bodyMedium, { color: g.neutral700, flex: 1, fontSize: 16 }]}
                    placeholder="Enter your password"
                    placeholderTextColor={g.neutral500}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons 
                      name={showPassword ? "eye-off-outline" : "eye-outline"} 
                      size={20} 
                      color={g.neutral500} 
                    />
                  </Pressable>
                </View>
              </View>

              {/* Sign In/Up Button */}
              <Pressable
                onPress={handleSubmit}
                disabled={isLoading}
                style={{
                  backgroundColor: g.primaryBlue,
                  paddingVertical: 18,
                  borderRadius: 16,
                  alignItems: 'center',
                  marginBottom: 20,
                  opacity: isLoading ? 0.7 : 1,
                  shadowColor: g.primaryBlue,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 4,
                }}
              >
                <Text style={[g.labelLarge, { 
                  color: g.white, 
                  fontWeight: '600',
                  fontSize: 16
                }]}>
                  {isLoading ? '⏳ Loading...' : (isSignUp ? '🚀 Create Account' : '✨ Sign In')}
                </Text>
              </Pressable>

              {/* Toggle Sign Up/Sign In */}
              <Pressable
                onPress={() => setIsSignUp(!isSignUp)}
                style={{ alignItems: 'center', paddingVertical: 12 }}
              >
                <Text style={[g.bodyMedium, { color: g.primaryBlue, fontWeight: '500' }]}>
                  {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                </Text>
              </Pressable>
            </Animated.View>

            {/* Guest Sign In */}
            <Animated.View style={{ 
              alignItems: 'center', 
              marginBottom: 32,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }}>
              <Text style={[g.bodySmall, { 
                color: g.neutral500, 
                marginBottom: 16, 
                textAlign: 'center' 
              }]}>
                Want to explore without an account?
              </Text>
              <Pressable
                onPress={handleGuestSignIn}
                style={{
                  backgroundColor: g.neutral200,
                  paddingHorizontal: 32,
                  paddingVertical: 16,
                  borderRadius: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: g.neutral300,
                }}
              >
                <Text style={{ fontSize: 20, marginRight: 8 }}>👤</Text>
                <Text style={[g.bodyMedium, { color: g.neutral700, fontWeight: '500' }]}>
                  Continue as Guest
                </Text>
              </Pressable>
            </Animated.View>

            {/* Features Grid */}
            <Animated.View style={{ 
              marginBottom: 40,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }}>
              <Text style={[g.bodySmall, { 
                color: g.neutral500, 
                textAlign: 'center', 
                marginBottom: 20,
                fontWeight: '500'
              }]}>
                What makes Arya special:
              </Text>
              <View style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between',
                paddingHorizontal: 8
              }}>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: g.primaryBlue,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                  }}>
                    <Text style={{ fontSize: 24 }}>🎤</Text>
                  </View>
                  <Text style={[g.bodySmall, { 
                    color: g.neutral600, 
                    textAlign: 'center',
                    fontWeight: '500',
                    fontSize: 11
                  }]}>
                    Live Transcription
                  </Text>
                </View>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: g.primaryBlue,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                  }}>
                    <Text style={{ fontSize: 24 }}>🧠</Text>
                  </View>
                  <Text style={[g.bodySmall, { 
                    color: g.neutral600, 
                    textAlign: 'center',
                    fontWeight: '500',
                    fontSize: 11
                  }]}>
                    AI Insights
                  </Text>
                </View>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: g.primaryBlue,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                  }}>
                    <Text style={{ fontSize: 24 }}>🛡️</Text>
                  </View>
                  <Text style={[g.bodySmall, { 
                    color: g.neutral600, 
                    textAlign: 'center',
                    fontWeight: '500',
                    fontSize: 11
                  }]}>
                    Privacy First
                  </Text>
                </View>
              </View>
            </Animated.View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}