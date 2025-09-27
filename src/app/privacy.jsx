import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { 
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import { ArrowLeft, Shield, Mic, CloudUpload, Database, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/TranslationContext';

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { fontSize } = useTranslation();

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  const getFontSize = (base) => {
    const multipliers = { Large: 1, Larger: 1.2, Largest: 1.4 };
    return base * (multipliers[fontSize] || 1.2);
  };

  if (!fontsLoaded) {
    return null;
  }

  const PrivacyPoint = ({ icon: Icon, title, description, isLast = false }) => (
    <View style={{
      flexDirection: 'row',
      paddingVertical: 16,
      paddingHorizontal: 24,
      backgroundColor: theme.colors.cardBackground,
      borderBottomWidth: isLast ? 0 : 1,
      borderBottomColor: theme.colors.borderLight
    }}>
      <View style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.surfaceElevated,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        alignSelf: 'flex-start'
      }}>
        <Icon size={20} color={theme.colors.primary} />
      </View>
      
      <View style={{ flex: 1 }}>
        <Text style={{
          fontFamily: 'Inter_600SemiBold',
          fontSize: getFontSize(16),
          color: theme.colors.text,
          marginBottom: 4
        }}>
          {title}
        </Text>
        <Text style={{
          fontFamily: 'Inter_400Regular',
          fontSize: getFontSize(14),
          color: theme.colors.textSecondary,
          lineHeight: getFontSize(20)
        }}>
          {description}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={theme.colors.statusBarStyle} />

      {/* Header */}
      <View style={{
        paddingTop: insets.top + 20,
        paddingHorizontal: 24,
        paddingBottom: 20,
        flexDirection: 'row',
        alignItems: 'center'
      }}>
        <TouchableOpacity
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: theme.colors.surfaceElevated,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 16
          }}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>

        <Text style={{
          fontFamily: 'Inter_600SemiBold',
          fontSize: getFontSize(24),
          color: theme.colors.text
        }}>
          Privacy & Data
        </Text>
      </View>

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        
        {/* Header Icon */}
        <View style={{
          alignItems: 'center',
          paddingVertical: 32
        }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: theme.colors.primary + '20',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 16
          }}>
            <Shield size={40} color={theme.colors.primary} />
          </View>
          
          <Text style={{
            fontFamily: 'Inter_600SemiBold',
            fontSize: getFontSize(20),
            color: theme.colors.text,
            textAlign: 'center',
            marginBottom: 8
          }}>
            Your Privacy Matters
          </Text>
          
          <Text style={{
            fontFamily: 'Inter_400Regular',
            fontSize: getFontSize(16),
            color: theme.colors.textSecondary,
            textAlign: 'center',
            lineHeight: getFontSize(22),
            paddingHorizontal: 24
          }}>
            SideTalk is designed with privacy in mind. Here's how your data is handled:
          </Text>
        </View>

        {/* Privacy Points */}
        <View style={{
          backgroundColor: theme.colors.cardBackground,
          borderRadius: 12,
          marginHorizontal: 24,
          marginBottom: 24,
          overflow: 'hidden'
        }}>
          <PrivacyPoint
            icon={Mic}
            title="Audio Processing"
            description="Your voice is streamed to translation services for real-time processing. Audio is not stored or recorded by SideTalk."
          />
          
          <PrivacyPoint
            icon={CloudUpload}
            title="Secure Transmission"
            description="All audio data is encrypted during transmission using industry-standard security protocols."
          />
          
          <PrivacyPoint
            icon={Database}
            title="No Cloud Storage"
            description="By default, no translations are saved. You can optionally enable local storage on your device in Settings."
          />
          
          <PrivacyPoint
            icon={Trash2}
            title="Automatic Deletion"
            description="Translation data is automatically deleted by third-party services after processing. Nothing persists unless you choose to save it locally."
            isLast
          />
        </View>

        {/* Third-Party Notice */}
        <View style={{
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: 12,
          padding: 20,
          marginHorizontal: 24,
          marginBottom: 24
        }}>
          <Text style={{
            fontFamily: 'Inter_600SemiBold',
            fontSize: getFontSize(16),
            color: theme.colors.text,
            marginBottom: 12
          }}>
            Third-Party Services
          </Text>
          <Text style={{
            fontFamily: 'Inter_400Regular',
            fontSize: getFontSize(14),
            color: theme.colors.textSecondary,
            lineHeight: getFontSize(20),
            marginBottom: 16
          }}>
            SideTalk uses OpenAI's Realtime API for speech-to-speech translation. Your audio is processed according to their privacy policy and terms of service.
          </Text>
          <Text style={{
            fontFamily: 'Inter_500Medium',
            fontSize: getFontSize(14),
            color: theme.colors.primary
          }}>
            Learn more about OpenAI's privacy practices
          </Text>
        </View>

        {/* Your Control */}
        <View style={{
          backgroundColor: theme.colors.cardBackground,
          borderRadius: 12,
          padding: 20,
          marginHorizontal: 24,
          marginBottom: 24
        }}>
          <Text style={{
            fontFamily: 'Inter_600SemiBold',
            fontSize: getFontSize(16),
            color: theme.colors.text,
            marginBottom: 12
          }}>
            You're in Control
          </Text>
          <Text style={{
            fontFamily: 'Inter_400Regular',
            fontSize: getFontSize(14),
            color: theme.colors.textSecondary,
            lineHeight: getFontSize(20),
            marginBottom: 16
          }}>
            • Turn transcript saving on or off at any time{'\n'}
            • Delete all saved transcripts with one tap{'\n'}
            • No account required - everything stays on your device{'\n'}
            • Stop translation sessions instantly
          </Text>
        </View>

        {/* Legal Notice */}
        <View style={{
          backgroundColor: theme.colors.error + '10',
          borderColor: theme.colors.error + '40',
          borderWidth: 1,
          borderRadius: 12,
          padding: 20,
          marginHorizontal: 24
        }}>
          <Text style={{
            fontFamily: 'Inter_600SemiBold',
            fontSize: getFontSize(16),
            color: theme.colors.error,
            marginBottom: 8
          }}>
            Important Disclaimer
          </Text>
          <Text style={{
            fontFamily: 'Inter_400Regular',
            fontSize: getFontSize(14),
            color: theme.colors.text,
            lineHeight: getFontSize(20)
          }}>
            This app helps with everyday conversation. It is not a medical or legal interpreter. Accuracy may vary. Do not use for emergency situations or critical communications.
          </Text>
        </View>

      </ScrollView>

      {/* Accept Button */}
      <View style={{
        padding: 24,
        paddingBottom: insets.bottom + 24,
        backgroundColor: theme.colors.background,
        borderTopWidth: 1,
        borderTopColor: theme.colors.borderLight
      }}>
        <TouchableOpacity
          style={{
            backgroundColor: theme.colors.primary,
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center'
          }}
          onPress={() => router.back()}
        >
          <Text style={{
            fontFamily: 'Inter_600SemiBold',
            fontSize: getFontSize(16),
            color: '#FFFFFF'
          }}>
            I Understand
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}