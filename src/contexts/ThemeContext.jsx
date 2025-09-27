import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const theme = {
    isDark,
    colors: {
      // Background colors - High contrast for accessibility
      background: isDark ? '#000000' : '#FFFFFF',
      surface: isDark ? '#1A1A1A' : '#FFFFFF',
      surfaceElevated: isDark ? '#2A2A2A' : '#F5F5F7',
      
      // Text colors - WCAG AA compliant
      text: isDark ? '#FFFFFF' : '#000000',
      textSecondary: isDark ? '#E5E5E7' : '#3A3A3C',
      textTertiary: isDark ? '#AEAEB2' : '#8E8E93',
      
      // Primary colors
      primary: '#007AFF',
      primaryDark: isDark ? '#0A84FF' : '#007AFF',
      
      // Status colors
      success: '#34C759',
      warning: '#FF9500',
      error: '#FF3B30',
      
      // Border and separator colors
      border: isDark ? '#38383A' : '#C6C6C8',
      borderLight: isDark ? '#2C2C2E' : '#E5E5EA',
      separator: isDark ? '#38383A' : '#C6C6C8',
      
      // Input and field colors
      inputBackground: isDark ? '#1C1C1E' : '#F2F2F7',
      inputBackgroundFocused: isDark ? '#2C2C2E' : '#FFFFFF',
      placeholder: isDark ? '#8E8E93' : '#8E8E93',
      
      // Status bar
      statusBarStyle: isDark ? 'light' : 'dark',
      
      // Card and container colors
      cardBackground: isDark ? '#1C1C1E' : '#FFFFFF',
      cardBorder: isDark ? '#2C2C2E' : '#E5E5EA',
      
      // Button colors
      buttonSecondary: isDark ? '#2C2C2E' : '#F2F2F7',
      buttonSecondaryText: isDark ? '#FFFFFF' : '#007AFF',
      
      // Special UI elements
      audioLevel: '#34C759',
      audioLevelBackground: isDark ? '#1C1C1E' : '#F2F2F7',
      
      // Shadow colors (for elevation)
      shadow: isDark ? 'rgba(0, 0, 0, 0.8)' : 'rgba(0, 122, 255, 0.2)',
    }
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};