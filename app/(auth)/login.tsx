import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { Ionicons } from '@expo/vector-icons';

export default function LoginScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const { user, loading, signIn, signUp, signInAsGuest, isGuest } = useSupabaseAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: g.neutral150 }}>
        <Text style={[g.bodyMedium, { color: g.neutral600 }]}>Loading...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: g.neutral150 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 48 }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: g.primaryBlue,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
              ...g.buttonShadow,
            }}>
              <Ionicons name="heart" size={40} color={g.black} />
            </View>
            
            <Text style={[g.titleLarge, { color: g.neutral700, textAlign: 'center', marginBottom: 8 }]}>
              Welcome to CardioClue.ly
            </Text>
            <Text style={[g.bodyMedium, { color: g.neutral500, textAlign: 'center' }]}>
              Your AI-powered medical conversation assistant
            </Text>
          </View>

          {/* Auth Form */}
          <View style={{
            backgroundColor: g.white,
            borderRadius: 20,
            padding: 24,
            ...g.cardShadow,
          }}>
            <Text style={[g.titleMedium, { color: g.neutral700, textAlign: 'center', marginBottom: 24 }]}>
              {isSignUp ? 'Create Account' : 'Sign In'}
            </Text>

            {/* Email Input */}
            <View style={{ marginBottom: 16 }}>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 8 }]}>Email</Text>
              <View style={{
                backgroundColor: g.neutral150,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Ionicons name="mail-outline" size={20} color={g.neutral500} style={{ marginRight: 12 }} />
                <TextInput
                  style={[g.bodyMedium, { color: g.neutral700, flex: 1 }]}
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
            <View style={{ marginBottom: 24 }}>
              <Text style={[g.bodyMedium, { color: g.neutral700, marginBottom: 8 }]}>Password</Text>
              <View style={{
                backgroundColor: g.neutral150,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Ionicons name="lock-closed-outline" size={20} color={g.neutral500} style={{ marginRight: 12 }} />
                <TextInput
                  style={[g.bodyMedium, { color: g.neutral700, flex: 1 }]}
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
                padding: 16,
                borderRadius: 12,
                alignItems: 'center',
                marginBottom: 16,
                opacity: isLoading ? 0.7 : 1,
                ...g.buttonShadow,
              }}
            >
              <Text style={[g.labelLarge, { color: g.black, fontWeight: '600' }]}>
                {isLoading ? 'Loading...' : (isSignUp ? 'Create Account' : 'Sign In')}
              </Text>
            </Pressable>

            {/* Toggle Sign Up/Sign In */}
            <Pressable
              onPress={() => setIsSignUp(!isSignUp)}
              style={{ alignItems: 'center', marginBottom: 16 }}
            >
              <Text style={[g.bodyMedium, { color: g.primaryBlue }]}>
                {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
              </Text>
            </Pressable>
          </View>

          {/* Guest Sign In */}
          <View style={{ marginTop: 24, alignItems: 'center' }}>
            <Text style={[g.bodySmall, { color: g.neutral500, marginBottom: 12, textAlign: 'center' }]}>
              Want to try without an account?
            </Text>
            <Pressable
              onPress={handleGuestSignIn}
              style={{
                backgroundColor: g.neutral200,
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="person-outline" size={20} color={g.neutral700} style={{ marginRight: 8 }} />
              <Text style={[g.bodyMedium, { color: g.neutral700, fontWeight: '500' }]}>
                Continue as Guest
              </Text>
            </Pressable>
          </View>

          {/* Features */}
          <View style={{ marginTop: 32 }}>
            <Text style={[g.bodySmall, { color: g.neutral500, textAlign: 'center', marginBottom: 16 }]}>
              What you'll get:
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Ionicons name="mic" size={24} color={g.primaryBlue} />
                <Text style={[g.bodySmall, { color: g.neutral600, marginTop: 4, textAlign: 'center' }]}>
                  Live Transcription
                </Text>
              </View>
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Ionicons name="bulb" size={24} color={g.primaryBlue} />
                <Text style={[g.bodySmall, { color: g.neutral600, marginTop: 4, textAlign: 'center' }]}>
                  AI Insights
                </Text>
              </View>
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Ionicons name="shield-checkmark" size={24} color={g.primaryBlue} />
                <Text style={[g.bodySmall, { color: g.neutral600, marginTop: 4, textAlign: 'center' }]}>
                  Privacy First
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}