# Authentication & Database Setup Guide

## Overview
The app now includes a complete authentication system using Clerk for user management and Supabase for database storage.

## Required Environment Variables

Create a `.env` file in the root directory with the following variables:

```bash
# Clerk Authentication
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your-clerk-publishable-key-here

# Supabase Database
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here

# OpenAI API (for AI features)
OPENAI_API_KEY=your-openai-api-key-here
```

## Setup Instructions

### 1. Clerk Setup
1. Go to [clerk.com](https://clerk.com) and create an account
2. Create a new application
3. Copy your publishable key from the API Keys section
4. Add it to your `.env` file as `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`

### 2. Supabase Setup
1. Go to [supabase.com](https://supabase.com) and create an account
2. Create a new project
3. Go to Settings > API
4. Copy your project URL and anon key
5. Add them to your `.env` file

### 3. Database Schema
Create the following table in your Supabase database:

```sql
CREATE TABLE user_profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  height DECIMAL,
  weight DECIMAL,
  health_goals TEXT[],
  age INTEGER,
  gender TEXT,
  body_type TEXT,
  activity_level TEXT,
  medical_conditions TEXT[],
  medications TEXT[],
  allergies TEXT[],
  family_history TEXT[],
  lifestyle JSONB,
  precision_medicine JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Features Implemented

### Authentication Flow
- ✅ **Login/Signup Screen**: Beautiful UI with email/password authentication
- ✅ **Guest Mode**: "Continue as Guest" option for testing without account
- ✅ **Onboarding Flow**: Multi-step health profile setup for new users
- ✅ **Authentication Guards**: Automatic routing based on auth state
- ✅ **Logout Functionality**: Sign out option in settings

### User Profile Integration
- ✅ **Supabase Integration**: User profiles stored in cloud database
- ✅ **Profile Context**: Onboarding data used for AI responses
- ✅ **Guest Mode Support**: Limited functionality for guest users
- ✅ **Profile Management**: Update profile data through onboarding

### UI/UX Features
- ✅ **Beautiful Login Screen**: Professional design with app branding
- ✅ **Progress Indicators**: Step-by-step onboarding with progress bars
- ✅ **Form Validation**: Required field validation and error handling
- ✅ **Loading States**: Proper loading indicators during auth operations
- ✅ **Error Handling**: User-friendly error messages and fallbacks

## Testing the Implementation

### For Testing (Guest Mode)
1. Open the app
2. Tap "Continue as Guest" on the login screen
3. App will work with limited functionality
4. Guest status shown in settings

### For Full Testing (With Account)
1. Create a Clerk account and set up Supabase
2. Add environment variables
3. Sign up with email/password
4. Complete onboarding flow
5. Access full app functionality

## Navigation Flow

```
App Start
├── Not Authenticated → Login Screen
├── Authenticated (No Profile) → Onboarding
├── Authenticated (With Profile) → Main App
└── Guest Mode → Main App (Limited)
```

## Security Features
- ✅ **Secure Authentication**: Clerk handles secure auth flows
- ✅ **Database Security**: Supabase RLS (Row Level Security) ready
- ✅ **Guest Mode Isolation**: Limited access for guest users
- ✅ **Session Management**: Automatic session handling

## Next Steps
1. Set up Clerk and Supabase accounts
2. Add environment variables
3. Create database schema
4. Test authentication flow
5. Customize onboarding questions as needed

