import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { Platform } from 'react-native';
import { supabase } from '../database/supabase';

WebBrowser.maybeCompleteAuthSession();

export const useGoogleAuth = () => {
  const redirectUri = makeRedirectUri({
    scheme: 'com.cosmos.sidetalk',
    path: 'auth',
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    redirectUri,
    scopes: ['profile', 'email'],
  });

  const signInWithGoogle = async () => {
    try {
      const result = await promptAsync();
      
      if (result?.type === 'success') {
        const { authentication } = result;
        
        // Get user info from Google
        const userInfoResponse = await fetch(
          'https://www.googleapis.com/oauth2/v2/userinfo',
          {
            headers: { Authorization: `Bearer ${authentication.accessToken}` },
          }
        );
        
        const userInfo = await userInfoResponse.json();
        
        // Check if user exists in Supabase
        const { data: existingUser } = await supabase
          .from('users')
          .select('*')
          .eq('google_id', userInfo.id)
          .single();
        
        let userId;
        
        if (!existingUser) {
          // Create new user
          const { data: newUser, error } = await supabase
            .from('users')
            .insert({
              google_id: userInfo.id,
              email: userInfo.email,
              name: userInfo.name,
            })
            .select()
            .single();
            
          if (error) throw error;
          userId = newUser.id;
          
          // Create default preferences
          await supabase.from('user_preferences').insert({
            user_id: userId,
          });
        } else {
          userId = existingUser.id;
        }
        
        // Sign in to Supabase with custom token
        // Note: In production, you'd want to use a server function to generate a JWT
        const { error: signInError } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: authentication.idToken,
        });
        
        if (signInError) throw signInError;
        
        return { success: true, user: { ...userInfo, id: userId } };
      }
      
      return { success: false, error: 'Authentication cancelled' };
    } catch (error) {
      console.error('Google sign-in error:', error);
      return { success: false, error: error.message };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Sign-out error:', error);
      return { success: false, error: error.message };
    }
  };

  return {
    request,
    response,
    promptAsync,
    signInWithGoogle,
    signOut,
  };
};