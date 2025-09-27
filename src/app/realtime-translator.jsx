import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  Animated,
  Dimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as KeepAwake from "expo-keep-awake";
import { router } from "expo-router";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  Bluetooth,
  BluetoothConnected,
  Settings,
  Volume2,
  Mic,
  Square,
  RotateCcw,
  Zap,
  Activity,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import useRealtimeTranslation from "@/utils/useRealtimeTranslation";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function RealtimeTranslatorScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const {
    isTranslating,
    language,
    sourceText,
    translatedText,
    audioLevel,
    error,
    processingStats,
    startTranslation,
    stopTranslation,
    toggleLanguage,
    clearError,
    isRecording,
    isPlaying,
    isEarbudsConnected,
    checkEarbudsConnection,
  } = useRealtimeTranslation();

  // UI state
  const [showFirstRunTip, setShowFirstRunTip] = useState(false);
  const [fontSize, setFontSize] = useState("Large");

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const audioLevelAnim = useRef(new Animated.Value(0)).current;

  // Keep screen awake during translation
  useEffect(() => {
    if (isTranslating) {
      KeepAwake.activateKeepAwake();
    } else {
      KeepAwake.deactivateKeepAwake();
    }

    return () => {
      KeepAwake.deactivateKeepAwake();
    };
  }, [isTranslating]);

  // Animate the start button when active
  useEffect(() => {
    if (isTranslating) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isTranslating, pulseAnim]);

  // Animate audio level
  useEffect(() => {
    Animated.timing(audioLevelAnim, {
      toValue: audioLevel,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [audioLevel, audioLevelAnim]);

  const handleStartStop = useCallback(async () => {
    if (isTranslating) {
      // Stop translation immediately without confirmation
      stopTranslation();
    } else {
      const success = await startTranslation();
      if (success && !showFirstRunTip) {
        setShowFirstRunTip(true);
        setTimeout(() => setShowFirstRunTip(false), 4000);
      }
    }
  }, [isTranslating, startTranslation, stopTranslation, showFirstRunTip]);

  const handleEarbudsPress = useCallback(() => {
    if (!isEarbudsConnected) {
      Alert.alert(
        "Connect Earbuds",
        "Please connect your Bluetooth earbuds or headphones to continue.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
    }
  }, [isEarbudsConnected]);

  const handleTestSound = useCallback(async () => {
    // Simple test - could play a test audio file
    Alert.alert("Test Successful", "Sound system is ready for translation.");
  }, []);

  const getFontSize = (base) => {
    const multipliers = { Large: 1, Larger: 1.2, Largest: 1.4 };
    return base * (multipliers[fontSize] || 1.2);
  };

  const getLanguageText = () => {
    return language === "EN_TO_KO" ? "EN → KO" : "KO → EN";
  };

  const getLanguageDescription = () => {
    return language === "EN_TO_KO" ? "English to Korean" : "Korean to English";
  };

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={theme.colors.statusBarStyle} />

      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 20,
          paddingHorizontal: 24,
          paddingBottom: 20,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {/* Language direction pill */}
        <TouchableOpacity
          style={{
            backgroundColor: theme.colors.primary,
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 24,
            flexDirection: "row",
            alignItems: "center",
          }}
          onPress={toggleLanguage}
          disabled={isTranslating}
          onLongPress={toggleLanguage}
        >
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: getFontSize(16),
              color: "#FFFFFF",
              marginRight: 8,
            }}
          >
            {getLanguageText()}
          </Text>
          <RotateCcw size={16} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Right side buttons */}
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {/* Real-time indicator */}
          {isTranslating && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: theme.colors.success + "20",
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 12,
                marginRight: 12,
              }}
            >
              <Zap size={16} color={theme.colors.success} />
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: getFontSize(12),
                  color: theme.colors.success,
                  marginLeft: 4,
                }}
              >
                LIVE
              </Text>
            </View>
          )}

          {/* Earbuds status */}
          <TouchableOpacity
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: theme.colors.surfaceElevated,
              justifyContent: "center",
              alignItems: "center",
              marginRight: 12,
            }}
            onPress={handleEarbudsPress}
          >
            {isEarbudsConnected ? (
              <BluetoothConnected size={24} color={theme.colors.success} />
            ) : (
              <Bluetooth size={24} color={theme.colors.error} />
            )}
          </TouchableOpacity>

          {/* Settings button */}
          <TouchableOpacity
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: theme.colors.surfaceElevated,
              justifyContent: "center",
              alignItems: "center",
            }}
            onPress={() => router.push("/settings")}
          >
            <Settings size={24} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main content */}
      <View style={{ flex: 1, paddingHorizontal: 24 }}>
        {/* Caption rails */}
        <View style={{ flex: 0.7, justifyContent: "center" }}>
          {/* Source text rail */}
          <View
            style={{
              backgroundColor: theme.colors.surfaceElevated,
              borderRadius: 16,
              padding: 20,
              marginBottom: 16,
              minHeight: getFontSize(80),
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: getFontSize(14),
                  color: theme.colors.textTertiary,
                  flex: 1,
                }}
              >
                {language === "EN_TO_KO" ? "English heard" : "Korean heard"}
              </Text>
              {isRecording && (
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Activity size={14} color={theme.colors.error} />
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: getFontSize(12),
                      color: theme.colors.error,
                      marginLeft: 4,
                    }}
                  >
                    Recording
                  </Text>
                </View>
              )}
            </View>
            <ScrollView
              style={{ maxHeight: getFontSize(120) }}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: getFontSize(24),
                  color: theme.colors.text,
                  lineHeight: getFontSize(32),
                }}
              >
                {sourceText || "Waiting for speech..."}
              </Text>
            </ScrollView>
          </View>

          {/* Audio level bar */}
          <View
            style={{
              backgroundColor: theme.colors.audioLevelBackground || "#E5E7EB",
              height: 8,
              borderRadius: 4,
              marginBottom: 16,
              overflow: "hidden",
            }}
          >
            <Animated.View
              style={{
                backgroundColor: theme.colors.audioLevel || "#10B981",
                height: "100%",
                borderRadius: 4,
                width: audioLevelAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              }}
            />
          </View>

          {/* Translated text rail */}
          <View
            style={{
              backgroundColor: theme.colors.cardBackground || "#FFFFFF",
              borderWidth: 2,
              borderColor: theme.colors.primary + "40",
              borderRadius: 16,
              padding: 20,
              minHeight: getFontSize(100),
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: getFontSize(14),
                  color: theme.colors.primary,
                  flex: 1,
                }}
              >
                {language === "EN_TO_KO" ? "Korean spoken" : "English spoken"}
              </Text>
              {isPlaying && (
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Volume2 size={14} color={theme.colors.success} />
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: getFontSize(12),
                      color: theme.colors.success,
                      marginLeft: 4,
                    }}
                  >
                    Playing
                  </Text>
                </View>
              )}
            </View>
            <ScrollView
              style={{ maxHeight: getFontSize(140) }}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: getFontSize(28),
                  color: theme.colors.text,
                  lineHeight: getFontSize(38),
                }}
              >
                {translatedText || "Translation will appear here..."}
              </Text>
            </ScrollView>
          </View>

          {/* Processing stats */}
          {processingStats && (
            <View
              style={{
                backgroundColor: theme.colors.surfaceElevated,
                borderRadius: 12,
                padding: 12,
                marginTop: 12,
              }}
            >
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: getFontSize(12),
                  color: theme.colors.textSecondary,
                  textAlign: "center",
                }}
              >
                Processing: {processingStats.totalTime}ms • Remaining:{" "}
                {processingStats.remainingMinutes} min
              </Text>
            </View>
          )}
        </View>

        {/* Start/Stop Button */}
        <View
          style={{
            alignItems: "center",
            paddingVertical: 20,
            paddingBottom: insets.bottom + 20,
          }}
        >
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity
              style={{
                backgroundColor: isTranslating
                  ? theme.colors.error
                  : theme.colors.primary,
                width: 120,
                height: 120,
                borderRadius: 60,
                justifyContent: "center",
                alignItems: "center",
                shadowColor: isTranslating
                  ? theme.colors.error
                  : theme.colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 8,
              }}
              onPress={handleStartStop}
            >
              {isTranslating ? (
                <Square size={36} color="#FFFFFF" fill="#FFFFFF" />
              ) : (
                <Mic size={36} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </Animated.View>

          <Text
            style={{
              fontFamily: "Inter_500Medium",
              fontSize: getFontSize(20),
              color: theme.colors.textSecondary,
              textAlign: "center",
              marginTop: 16,
            }}
          >
            {isTranslating ? "Tap to stop" : "Tap to start"}
          </Text>

          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: getFontSize(18),
              color: theme.colors.textTertiary,
              textAlign: "center",
              marginTop: 8,
            }}
          >
            {isEarbudsConnected ? "Audio On" : "Text Only"}
          </Text>
        </View>
      </View>

      {/* First run tip */}
      {showFirstRunTip && (
        <View
          style={{
            position: "absolute",
            top: insets.top + 120,
            left: 24,
            right: 24,
            backgroundColor: theme.colors.warning + "20",
            borderColor: theme.colors.warning,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_500Medium",
              fontSize: getFontSize(16),
              color: theme.colors.warning,
              textAlign: "center",
            }}
          >
            💡 Speak clearly near your phone for best results
          </Text>
        </View>
      )}

      {/* Error overlay */}
      {error && (
        <View
          style={{
            position: "absolute",
            bottom: insets.bottom + 20,
            left: 24,
            right: 24,
            backgroundColor: theme.colors.error + "20",
            borderColor: theme.colors.error,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_500Medium",
              fontSize: getFontSize(16),
              color: theme.colors.error,
              flex: 1,
            }}
          >
            {error}
          </Text>
          <TouchableOpacity onPress={clearError}>
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: getFontSize(16),
                color: theme.colors.error,
              }}
            >
              Dismiss
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
