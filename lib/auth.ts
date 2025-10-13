import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// User profile interface for database
export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  height?: number;
  weight?: number;
  healthGoals?: string[];
  age?: number;
  gender?: string;
  bodyType?: string;
  activityLevel?: string;
  medicalConditions?: string[];
  medications?: string[];
  allergies?: string[];
  familyHistory?: string[];
  lifestyle?: {
    diet?: string;
    smoking?: string;
    alcohol?: string;
  };
  precisionMedicine?: {
    geneticPredispositions?: string[];
    environmentalFactors?: string[];
    lifestylePreferences?: string[];
  };
  created_at?: string;
  updated_at?: string;
}

// Database operations
export const authService = {
  // Create user profile in Supabase
  async createUserProfile(userId: string, email: string, profileData: Partial<UserProfile> = {}): Promise<UserProfile | null> {
    try {
      const profile: UserProfile = {
        id: userId,
        email,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...profileData,
      };

      const { data, error } = await supabase
        .from('user_profiles')
        .insert([profile])
        .select()
        .single();

      if (error) {
        console.error('Error creating user profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error creating user profile:', error);
      return null;
    }
  },

  // Get user profile from Supabase
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  },

  // Update user profile in Supabase
  async updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        console.error('Error updating user profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error updating user profile:', error);
      return null;
    }
  },

  // Check if user profile exists
  async profileExists(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('id', userId)
        .single();

      return !error && !!data;
    } catch (error) {
      console.error('Error checking profile existence:', error);
      return false;
    }
  },
};

