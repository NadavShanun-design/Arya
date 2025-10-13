# Supabase Authentication Setup

## Environment Variables Required

Create a `.env` file in the root directory with the following variables:

```bash
# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# API Configuration  
EXPO_PUBLIC_API_BASE_URL=https://your-api.vercel.app
```

## Supabase Setup Steps

1. **Create a Supabase Project**
   - Go to [supabase.com](https://supabase.com)
   - Create a new project
   - Get your project URL and anon key from the API settings

2. **Configure Authentication**
   - In your Supabase dashboard, go to Authentication > Settings
   - Configure your site URL (for development: `exp://localhost:8081`)
   - Enable email authentication

3. **Database Setup (Optional)**
   - You can create user profiles table if needed
   - For now, the app works with just authentication

## Features Implemented

✅ **Email/Password Authentication**
- Sign up with email and password
- Sign in with email and password
- Email verification (user receives email to verify account)

✅ **Guest Mode**
- Users can continue as guest without creating account
- Guest users have limited features
- Guest data is stored locally only

✅ **Session Management**
- Automatic session persistence
- Auto-refresh tokens
- Secure logout

✅ **User Interface**
- Beautiful login/signup screen
- Guest sign-in option
- Account status in settings
- Sign out functionality

## Usage

1. **For Development**: Use the guest sign-in feature
2. **For Production**: Users create accounts with email/password
3. **API Integration**: Ready for your Supabase API keys

## Next Steps

1. Add your Supabase credentials to `.env` file
2. Test the authentication flow
3. Configure your Supabase project settings
4. Add any additional user profile features as needed

