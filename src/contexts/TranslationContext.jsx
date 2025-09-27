import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

const TranslationContext = createContext();

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error("useTranslation must be used within a TranslationProvider");
  }
  return context;
};

export const TranslationProvider = ({ children }) => {
  // Translation state
  const [isTranslating, setIsTranslating] = useState(false);
  const [language, setLanguage] = useState("EN_TO_KO"); // EN_TO_KO or KO_TO_EN
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [sessionStarted, setSessionStarted] = useState(false);

  // Earbuds state
  const [isEarbudsConnected, setIsEarbudsConnected] = useState(false);

  // Settings state
  const [fontSize, setFontSize] = useState("Larger"); // Large, Larger, Largest
  const [saveTranscripts, setSaveTranscripts] = useState(false);
  const [autoStart, setAutoStart] = useState(false);

  // Error state
  const [error, setError] = useState(null);
  const [networkError, setNetworkError] = useState(false);

  // Audio refs
  const audioLevelInterval = useRef(null);

  // Initialize on mount
  useEffect(() => {
    loadSettings();
    checkEarbudsConnection();

    return () => {
      if (audioLevelInterval.current) {
        clearInterval(audioLevelInterval.current);
      }
    };
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await AsyncStorage.getItem("sideTalkSettings");
      if (settings) {
        const parsed = JSON.parse(settings);
        setFontSize(parsed.fontSize || "Larger");
        setSaveTranscripts(parsed.saveTranscripts || false);
        setAutoStart(parsed.autoStart || false);
        setLanguage(parsed.language || "EN_TO_KO");
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  };

  const saveSettings = async () => {
    try {
      const settings = {
        fontSize,
        saveTranscripts,
        autoStart,
        language,
      };
      await AsyncStorage.setItem("sideTalkSettings", JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings:", error);
    }
  };

  const checkEarbudsConnection = useCallback(() => {
    // Simulate earbuds connection check
    // In a real app, this would check Bluetooth audio devices
    const isConnected = Math.random() > 0.3; // 70% chance connected for demo
    setIsEarbudsConnected(isConnected);

    // Check periodically
    const interval = setInterval(() => {
      setIsEarbudsConnected((prev) => prev);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const toggleLanguage = useCallback(() => {
    const newLanguage = language === "EN_TO_KO" ? "KO_TO_EN" : "EN_TO_KO";
    setLanguage(newLanguage);

    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Clear current captions when switching languages
    setSourceText("");
    setTranslatedText("");
  }, [language]);

  const startTranslation = async () => {
    try {
      // Allow translation even without earbuds - just show text only
      setIsTranslating(true);
      setSessionStarted(true);
      setError(null);
      setNetworkError(false);

      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      // Start monitoring audio levels and mock translation
      startAudioLevelMonitoring();

      return true;
    } catch (error) {
      console.error("Failed to start translation:", error);
      setError("Failed to start translation");
      return false;
    }
  };

  const stopTranslation = async () => {
    try {
      setIsTranslating(false);
      setSessionStarted(false);
      setAudioLevel(0);

      // Stop monitoring audio levels
      if (audioLevelInterval.current) {
        clearInterval(audioLevelInterval.current);
        audioLevelInterval.current = null;
      }

      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      // Clear captions
      setSourceText("");
      setTranslatedText("");
    } catch (error) {
      console.error("Failed to stop translation:", error);
      setError("Failed to stop translation");
    }
  };

  const startAudioLevelMonitoring = () => {
    audioLevelInterval.current = setInterval(() => {
      // Simulate audio level changes
      const mockLevel = Math.random() * 0.8 + 0.1; // 0.1 to 0.9
      setAudioLevel(mockLevel);

      // Mock translation updates
      if (Math.random() > 0.7) {
        updateMockTranslation();
      }
    }, 1000);
  };

  const updateMockTranslation = async () => {
    // Generate realistic speech input scenarios
    const mockPhrases = {
      EN_TO_KO: {
        source: [
          "Hello, how are you today?",
          "I need help finding the pharmacy",
          "What time does the store close?",
          "Could you please help me?",
          "Thank you very much",
          "Excuse me, where is the bathroom?",
          "I would like to order some food",
          "How much does this cost?",
          "I don't speak Korean very well",
          "Can you speak more slowly please?",
        ],
      },
      KO_TO_EN: {
        source: [
          "안녕하세요",
          "도와주세요",
          "얼마예요?",
          "어디에 있어요?",
          "고마워요",
          "실례합니다",
          "천천히 말해주세요",
          "이해 못해요",
          "다시 한번 말해주세요",
          "영어로 말해주세요",
        ],
      },
    };

    const phrases = mockPhrases[language];
    const randomIndex = Math.floor(Math.random() * phrases.source.length);
    const sourcePhrase = phrases.source[randomIndex];

    // Set the source text immediately
    setSourceText(sourcePhrase);

    // Call the real translation API (text only - no TTS)
    try {
      const fromLang = language === "EN_TO_KO" ? "en" : "ko";
      const toLang = language === "EN_TO_KO" ? "ko" : "en";

      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sourcePhrase,
          fromLanguage: fromLang,
          toLanguage: toLang,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setTranslatedText(data.translatedText);
        setNetworkError(false);

        // Only play TTS audio if earbuds are connected
        if (isEarbudsConnected) {
          try {
            const ttsResponse = await fetch("/api/speech/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text: data.translatedText,
                language: toLang,
                voiceSpeed: 1.0,
              }),
            });

            if (ttsResponse.ok) {
              const ttsData = await ttsResponse.json();
              // Audio playback logic would go here
              // For now, just provide haptic feedback
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          } catch (ttsError) {
            console.error("TTS error:", ttsError);
            // Don't show TTS errors to user - text translation still works
          }
        }
        // If earbuds not connected, just show the translation text (no audio)
      } else {
        throw new Error("Translation API failed");
      }
    } catch (error) {
      console.error("Translation error:", error);
      setNetworkError(true);

      // Fallback to mock translations on error
      const fallbackTranslations = {
        EN_TO_KO: {
          "Hello, how are you today?": "안녕하세요, 오늘 어떻게 지내세요?",
          "I need help finding the pharmacy": "약국을 찾는데 도움이 필요해요",
          "What time does the store close?": "가게 몇 시에 문 닫아요?",
          "Could you please help me?": "도와주실 수 있나요?",
          "Thank you very much": "정말 고마워요",
          "Excuse me, where is the bathroom?":
            "실례합니다, 화장실이 어디에 있나요?",
          "I would like to order some food": "음식을 주문하고 싶어요",
          "How much does this cost?": "이거 얼마예요?",
          "I don't speak Korean very well": "저는 한국어를 잘 못해요",
          "Can you speak more slowly please?": "좀 더 천천히 말해주세요",
        },
        KO_TO_EN: {
          안녕하세요: "Hello",
          도와주세요: "Please help me",
          "얼마예요?": "How much is it?",
          "어디에 있어요?": "Where is it?",
          고마워요: "Thank you",
          실례합니다: "Excuse me",
          "천천히 말해주세요": "Please speak slowly",
          "이해 못해요": "I don't understand",
          "다시 한번 말해주세요": "Please say it again",
          "영어로 말해주세요": "Please speak in English",
        },
      };

      const fallback = fallbackTranslations[language][sourcePhrase];
      if (fallback) {
        setTimeout(() => {
          setTranslatedText(fallback);
        }, 1200); // Longer delay to simulate network retry
      }
    }
  };

  const testSound = async () => {
    try {
      // Simulate playing a test sound
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    } catch (error) {
      console.error("Failed to test sound:", error);
      return false;
    }
  };

  const clearError = () => {
    setError(null);
    setNetworkError(false);
  };

  // Auto-save settings when they change
  useEffect(() => {
    saveSettings();
  }, [fontSize, saveTranscripts, autoStart, language]);

  const value = {
    // Translation state
    isTranslating,
    language,
    sourceText,
    translatedText,
    audioLevel,
    sessionStarted,

    // Earbuds state
    isEarbudsConnected,

    // Settings state
    fontSize,
    setFontSize,
    saveTranscripts,
    setSaveTranscripts,
    autoStart,
    setAutoStart,

    // Error state
    error,
    networkError,
    clearError,

    // Actions
    toggleLanguage,
    startTranslation,
    stopTranslation,
    testSound,
    checkEarbudsConnection,
  };

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
};
