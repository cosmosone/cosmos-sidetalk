import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, onAuthStateChange } from '../database/supabase';
import { initializeRevenueCat } from '../billing/revenueCat';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  useEffect(() => {
    // Check for existing session
    checkSession();

    // Listen for auth changes
    const subscription = onAuthStateChange(async (event, session) => {
      setSession(session);
      
      if (session?.user) {
        await loadUserData(session.user.id);
        
        // Initialize RevenueCat with user ID
        await initializeRevenueCat(session.user.id);
      } else {
        setUser(null);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      
      if (session?.user) {
        await loadUserData(session.user.id);
        await initializeRevenueCat(session.user.id);
      }
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async (userId) => {
    try {
      // Load user profile from database
      const { data: userData, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;

      // Load user preferences
      const { data: preferences } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      setUser({
        ...userData,
        preferences: preferences || {
          voice_speed: 1.0,
          font_size: 'large',
          theme: 'light',
          auto_play_audio: true,
        },
      });

      // Cache user data locally
      await AsyncStorage.setItem('cached_user', JSON.stringify(userData));
    } catch (error) {
      console.error('Error loading user data:', error);
      
      // Try to load from cache if database fails
      try {
        const cached = await AsyncStorage.getItem('cached_user');
        if (cached) {
          setUser(JSON.parse(cached));
        }
      } catch (cacheError) {
        console.error('Cache load error:', cacheError);
      }
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      setSession(null);
      
      // Clear cached data
      await AsyncStorage.removeItem('cached_user');
      
      return { success: true };
    } catch (error) {
      console.error('Sign out error:', error);
      return { success: false, error: error.message };
    }
  };

  const updatePreferences = async (preferences) => {
    if (!user?.id) return { success: false, error: 'No user logged in' };

    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .update(preferences)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      setUser(prev => ({
        ...prev,
        preferences: data,
      }));

      return { success: true, preferences: data };
    } catch (error) {
      console.error('Update preferences error:', error);
      return { success: false, error: error.message };
    }
  };

  const value = {
    user,
    session,
    loading,
    signOut,
    updatePreferences,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};