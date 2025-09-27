import React, { useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import {
  ArrowLeft,
  Type,
  Languages,
  Save,
  RotateCcw,
  Shield,
  Trash2,
  Globe,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useTranslation } from "@/contexts/TranslationContext";
import { useLocalization } from "@/utils/useLocalization";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const {
    fontSize,
    setFontSize,
    saveTranscripts,
    setSaveTranscripts,
    autoStart,
    setAutoStart,
    language,
    toggleLanguage,
  } = useTranslation();
  const { t, appLanguage, changeAppLanguage } = useLocalization();

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  const handleSaveTranscriptsToggle = useCallback(
    (value) => {
      if (value) {
        Alert.alert(
          t("saveTranscriptsAlert"),
          t("saveTranscriptsAlertMessage"),
          [
            { text: t("cancel"), style: "cancel" },
            { text: t("enable"), onPress: () => setSaveTranscripts(true) },
          ],
        );
      } else {
        setSaveTranscripts(false);
      }
    },
    [setSaveTranscripts, t],
  );

  const handleDeleteAllTranscripts = useCallback(() => {
    Alert.alert(
      t("deleteAllTranscriptsAlert"),
      t("deleteAllTranscriptsAlertMessage"),
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("delete"),
          style: "destructive",
          onPress: () => {
            // Here you would delete all saved transcripts
            Alert.alert(t("deleted"), t("deletedMessage"));
          },
        },
      ],
    );
  }, [t]);

  const getFontSize = (base) => {
    const multipliers = { Large: 1, Larger: 1.2, Largest: 1.4 };
    return base * (multipliers[fontSize] || 1.2);
  };

  const getLanguageText = () => {
    return language === "EN_TO_KO"
      ? t("englishToKorean")
      : t("koreanToEnglish");
  };

  const handleAppLanguageToggle = useCallback(() => {
    const newLanguage = appLanguage === "ko" ? "en" : "ko";
    changeAppLanguage(newLanguage);
  }, [appLanguage, changeAppLanguage]);

  if (!fontsLoaded) {
    return null;
  }

  const SettingsSection = ({ title, children }) => (
    <View style={{ marginBottom: 32 }}>
      <Text
        style={{
          fontFamily: "Inter_500Medium",
          fontSize: getFontSize(14),
          color: theme.colors.textSecondary,
          marginBottom: 16,
          marginHorizontal: 24,
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  );

  const SettingsRow = ({
    icon: Icon,
    title,
    subtitle,
    onPress,
    rightElement,
    isLast = false,
  }) => (
    <TouchableOpacity
      style={{
        backgroundColor: theme.colors.cardBackground,
        paddingVertical: 16,
        paddingHorizontal: 24,
        flexDirection: "row",
        alignItems: "center",
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: theme.colors.borderLight,
      }}
      onPress={onPress}
      disabled={!onPress}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: theme.colors.surfaceElevated,
          justifyContent: "center",
          alignItems: "center",
          marginRight: 16,
        }}
      >
        <Icon size={20} color={theme.colors.primary} />
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: "Inter_600SemiBold",
            fontSize: getFontSize(16),
            color: theme.colors.text,
            marginBottom: subtitle ? 2 : 0,
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: getFontSize(14),
              color: theme.colors.textSecondary,
              lineHeight: getFontSize(18),
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {rightElement}
    </TouchableOpacity>
  );

  const FontSizeButton = ({ size, isActive, onPress }) => (
    <TouchableOpacity
      style={{
        backgroundColor: isActive
          ? theme.colors.primary
          : theme.colors.surfaceElevated,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
        marginRight: 8,
        minWidth: 80,
        alignItems: "center",
      }}
      onPress={onPress}
    >
      <Text
        style={{
          fontFamily: "Inter_600SemiBold",
          fontSize: getFontSize(14),
          color: isActive ? "#FFFFFF" : theme.colors.text,
        }}
      >
        {t(size.toLowerCase())}
      </Text>
    </TouchableOpacity>
  );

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
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: theme.colors.surfaceElevated,
            justifyContent: "center",
            alignItems: "center",
            marginRight: 16,
          }}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>

        <Text
          style={{
            fontFamily: "Inter_600SemiBold",
            fontSize: getFontSize(24),
            color: theme.colors.text,
          }}
        >
          {t("settings")}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* App Language Settings */}
        <SettingsSection title={t("appLanguage")}>
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderRadius: 12,
              marginHorizontal: 24,
            }}
          >
            <SettingsRow
              icon={Globe}
              title={t("appLanguage")}
              subtitle={appLanguage === "ko" ? t("korean") : t("english")}
              onPress={handleAppLanguageToggle}
              rightElement={
                <TouchableOpacity onPress={handleAppLanguageToggle}>
                  <RotateCcw size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              }
              isLast
            />
          </View>
        </SettingsSection>

        {/* Language Settings */}
        <SettingsSection title={t("translation")}>
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderRadius: 12,
              marginHorizontal: 24,
            }}
          >
            <SettingsRow
              icon={Languages}
              title={t("defaultDirection")}
              subtitle={getLanguageText()}
              onPress={toggleLanguage}
              rightElement={
                <TouchableOpacity onPress={toggleLanguage}>
                  <RotateCcw size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              }
              isLast
            />
          </View>
        </SettingsSection>

        {/* Display Settings */}
        <SettingsSection title={t("display")}>
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderRadius: 12,
              marginHorizontal: 24,
            }}
          >
            <View
              style={{
                paddingVertical: 16,
                paddingHorizontal: 24,
                flexDirection: "row",
                alignItems: "flex-start",
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: theme.colors.surfaceElevated,
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 16,
                }}
              >
                <Type size={20} color={theme.colors.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: getFontSize(16),
                    color: theme.colors.text,
                    marginBottom: 8,
                  }}
                >
                  {t("textSize")}
                </Text>

                <View style={{ flexDirection: "row" }}>
                  {["Large", "Larger", "Largest"].map((size) => (
                    <FontSizeButton
                      key={size}
                      size={size}
                      isActive={fontSize === size}
                      onPress={() => setFontSize(size)}
                    />
                  ))}
                </View>
              </View>
            </View>
          </View>
        </SettingsSection>

        {/* Privacy Settings */}
        <SettingsSection title={t("privacy")}>
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderRadius: 12,
              marginHorizontal: 24,
            }}
          >
            <SettingsRow
              icon={Shield}
              title={t("privacyAndData")}
              subtitle={t("privacyDataSubtitle")}
              onPress={() => router.push("/privacy")}
            />

            <SettingsRow
              icon={Save}
              title={t("saveTranscripts")}
              subtitle={t("saveTranscriptsSubtitle")}
              rightElement={
                <Switch
                  value={saveTranscripts}
                  onValueChange={handleSaveTranscriptsToggle}
                  trackColor={{
                    false: theme.colors.surfaceElevated,
                    true: theme.colors.primary + "40",
                  }}
                  thumbColor={
                    saveTranscripts
                      ? theme.colors.primary
                      : theme.colors.textTertiary
                  }
                />
              }
            />

            {saveTranscripts && (
              <SettingsRow
                icon={Trash2}
                title={t("deleteAllTranscripts")}
                subtitle={t("deleteTranscriptsSubtitle")}
                onPress={handleDeleteAllTranscripts}
                isLast
              />
            )}
          </View>
        </SettingsSection>

        {/* App Behavior */}
        <SettingsSection title={t("behavior")}>
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderRadius: 12,
              marginHorizontal: 24,
            }}
          >
            <SettingsRow
              icon={RotateCcw}
              title={t("autoStartOnLaunch")}
              subtitle={t("autoStartSubtitle")}
              rightElement={
                <Switch
                  value={autoStart}
                  onValueChange={setAutoStart}
                  trackColor={{
                    false: theme.colors.surfaceElevated,
                    true: theme.colors.primary + "40",
                  }}
                  thumbColor={
                    autoStart ? theme.colors.primary : theme.colors.textTertiary
                  }
                />
              }
              isLast
            />
          </View>
        </SettingsSection>

        {/* Privacy Notice */}
        <View
          style={{
            backgroundColor: theme.colors.surfaceElevated,
            borderRadius: 12,
            padding: 20,
            marginHorizontal: 24,
            marginTop: 16,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <Shield
              size={20}
              color={theme.colors.primary}
              style={{ marginRight: 12, marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: getFontSize(16),
                  color: theme.colors.text,
                  marginBottom: 8,
                }}
              >
                {t("privacyNotice")}
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: getFontSize(14),
                  color: theme.colors.textSecondary,
                  lineHeight: getFontSize(20),
                }}
              >
                {t("privacyNoticeMessage")}
              </Text>
            </View>
          </View>
        </View>

        {/* Legal Notice */}
        <View
          style={{
            backgroundColor: theme.colors.surfaceElevated,
            borderRadius: 12,
            padding: 20,
            marginHorizontal: 24,
            marginTop: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_500Medium",
              fontSize: getFontSize(14),
              color: theme.colors.textSecondary,
              textAlign: "center",
              lineHeight: getFontSize(20),
            }}
          >
            {t("legalNotice")}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
