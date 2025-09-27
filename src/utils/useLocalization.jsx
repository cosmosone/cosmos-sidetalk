import { useState, useEffect, createContext, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const translations = {
  ko: {
    // Common
    back: '뒤로',
    settings: '설정',
    cancel: '취소',
    delete: '삭제',
    enable: '활성화',
    save: '저장',
    dismiss: '닫기',
    
    // Main translator screen
    englishToKorean: '영어 → 한국어',
    koreanToEnglish: '한국어 → 영어',
    englishHeard: '들린 영어',
    koreanHeard: '들린 한국어',
    koreanSpoken: '말한 한국어',
    englishSpoken: '말한 영어',
    waitingForSpeech: '음성을 기다리는 중...',
    translationWillAppearHere: '번역이 여기에 나타납니다...',
    tapToStop: '중지하려면 탭',
    tapToStart: '시작하려면 탭',
    audioOn: '오디오 켜짐',
    textOnly: '텍스트만',
    placePhoneNearSpeaker: '💡 말하는 사람 근처에 휴대폰을 놓으세요',
    
    // Settings sections
    translation: '번역',
    display: '디스플레이',
    privacy: '개인정보',
    behavior: '동작',
    appLanguage: '앱 언어',
    
    // Settings items
    defaultDirection: '기본 방향',
    textSize: '글자 크기',
    privacyAndData: '개인정보 및 데이터',
    privacyDataSubtitle: '데이터 처리 방식 알아보기',
    saveTranscripts: '대화록 저장',
    saveTranscriptsSubtitle: '검토를 위해 번역 텍스트를 기기에 저장',
    deleteAllTranscripts: '모든 대화록 삭제',
    deleteTranscriptsSubtitle: '저장된 번역 기록을 영구적으로 삭제',
    autoStartOnLaunch: '실행 시 자동 시작',
    autoStartSubtitle: '설정을 건너뛰고 즉시 번역 시작',
    
    // Language options
    korean: '한국어',
    english: 'English',
    
    // Font sizes
    large: '크게',
    larger: '더 크게',
    largest: '가장 크게',
    
    // Alerts and messages
    connectEarbuds: '이어버드 연결',
    connectEarbudsMessage: '계속하려면 블루투스 이어버드나 헤드폰을 연결해주세요.',
    openSettings: '설정 열기',
    testSuccessful: '테스트 성공',
    testSuccessfulMessage: '이어버드로 소리가 제대로 작동합니다.',
    testFailed: '테스트 실패',
    testFailedMessage: '소리를 재생할 수 없습니다. 이어버드 연결을 확인하세요.',
    saveTranscriptsAlert: '대화록 저장',
    saveTranscriptsAlertMessage: '활성화하면 번역 텍스트가 나중에 검토할 수 있도록 기기에 저장됩니다. 개인정보 보호를 위해 기본적으로 비활성화되어 있습니다.',
    deleteAllTranscriptsAlert: '모든 대화록 삭제',
    deleteAllTranscriptsAlertMessage: '저장된 모든 번역 기록이 영구적으로 삭제됩니다. 이 작업은 취소할 수 없습니다.',
    deleted: '삭제됨',
    deletedMessage: '저장된 모든 대화록이 삭제되었습니다.',
    
    // Privacy notices
    privacyNotice: '개인정보 보호 안내',
    privacyNoticeMessage: '오디오는 실시간 처리를 위해 번역 서비스로 안전하게 전송됩니다. 대화록 저장을 켜지 않는 한 아무것도 저장되지 않습니다.',
    legalNotice: '이 앱은 일상 대화를 돕습니다. 의료 또는 법률 통역사가 아닙니다. 정확도가 다를 수 있습니다.',
    
    // Pricing screen
    purchaseMinutes: '시간 구매',
    currentBalance: '현재 잔액',
    minutes: '분',
    chooseYourPlan: '요금제 선택',
    purchaseMinutesDescription: '영어와 한국어 간 실시간 음성 번역을 위한 번역 시간을 구매하세요',
    mostPopular: '가장 인기',
    perfectForShortConversations: '짧은 대화에 완벽',
    greatForMeetingsAndCalls: '회의와 통화에 적합',
    bestValueForExtendedConversations: '긴 대화에 가장 좋은 가치',
    for: '',
    processing: '처리 중...',
    loading: '로딩 중...',
    signInToPurchase: '구매하려면 로그인',
    buyNow: '지금 구매',
    signInRequired: '로그인 필요',
    signInRequiredMessage: '번역 시간을 구매하려면 로그인해야 합니다.',
    signIn: '로그인',
    error: '오류',
    checkoutError: '결제를 시작하지 못했습니다. 다시 시도해주세요.',
    needHelpChoosing: '선택에 도움이 필요하신가요? 고객 지원에 문의하세요',
    securePaymentNotice: 'Stripe 기반 보안 결제. 모든 구매는 최종적입니다.',
    realtimeTranslationMinutes: '분의 실시간 번역',
    voiceToVoiceTranslation: '음성 대 음성 번역',
    translationHistorySaved: '번역 기록 저장',
    minutesNeverExpire: '시간이 만료되지 않음',
    
    // Other screens
    translator: '번역기',
    realtimeTranslator: '실시간 번역기',
  },
  
  en: {
    // Common
    back: 'Back',
    settings: 'Settings',
    cancel: 'Cancel',
    delete: 'Delete',
    enable: 'Enable',
    save: 'Save',
    dismiss: 'Dismiss',
    
    // Main translator screen
    englishToKorean: 'English → Korean',
    koreanToEnglish: 'Korean → English',
    englishHeard: 'English heard',
    koreanHeard: 'Korean heard',
    koreanSpoken: 'Korean spoken',
    englishSpoken: 'English spoken',
    waitingForSpeech: 'Waiting for speech...',
    translationWillAppearHere: 'Translation will appear here...',
    tapToStop: 'Tap to stop',
    tapToStart: 'Tap to start',
    audioOn: 'Audio On',
    textOnly: 'Text Only',
    placePhoneNearSpeaker: '💡 Place your phone near the person speaking',
    
    // Settings sections
    translation: 'Translation',
    display: 'Display',
    privacy: 'Privacy',
    behavior: 'Behavior',
    appLanguage: 'App Language',
    
    // Settings items
    defaultDirection: 'Default Direction',
    textSize: 'Text Size',
    privacyAndData: 'Privacy & Data',
    privacyDataSubtitle: 'Learn how your data is handled',
    saveTranscripts: 'Save Transcripts',
    saveTranscriptsSubtitle: 'Store translation text on device for review',
    deleteAllTranscripts: 'Delete All Transcripts',
    deleteTranscriptsSubtitle: 'Permanently remove saved translation history',
    autoStartOnLaunch: 'Auto Start on Launch',
    autoStartSubtitle: 'Skip setup and start translating immediately',
    
    // Language options
    korean: '한국어',
    english: 'English',
    
    // Font sizes
    large: 'Large',
    larger: 'Larger',
    largest: 'Largest',
    
    // Alerts and messages
    connectEarbuds: 'Connect Earbuds',
    connectEarbudsMessage: 'Please connect your Bluetooth earbuds or headphones to continue.',
    openSettings: 'Open Settings',
    testSuccessful: 'Test Successful',
    testSuccessfulMessage: 'Sound is working correctly with your earbuds.',
    testFailed: 'Test Failed',
    testFailedMessage: 'Could not play sound. Check your earbuds connection.',
    saveTranscriptsAlert: 'Save Transcripts',
    saveTranscriptsAlertMessage: 'When enabled, translation text will be stored on your device for later review. This is turned off by default for privacy.',
    deleteAllTranscriptsAlert: 'Delete All Transcripts',
    deleteAllTranscriptsAlertMessage: 'This will permanently delete all saved translation history. This cannot be undone.',
    deleted: 'Deleted',
    deletedMessage: 'All saved transcripts have been deleted.',
    
    // Privacy notices
    privacyNotice: 'Privacy Notice',
    privacyNoticeMessage: 'Audio is sent securely to the translation service for real-time processing. Nothing is stored unless you turn on transcript saving.',
    legalNotice: 'This app helps with everyday conversation. It is not a medical or legal interpreter. Accuracy may vary.',
    
    // Pricing screen
    purchaseMinutes: 'Purchase Minutes',
    currentBalance: 'Current Balance',
    minutes: 'minutes',
    chooseYourPlan: 'Choose Your Plan',
    purchaseMinutesDescription: 'Purchase translation minutes for real-time voice translation between English and Korean',
    mostPopular: 'Most Popular',
    perfectForShortConversations: 'Perfect for short conversations',
    greatForMeetingsAndCalls: 'Great for meetings and calls',
    bestValueForExtendedConversations: 'Best value for extended conversations',
    for: 'for',
    processing: 'Processing...',
    loading: 'Loading...',
    signInToPurchase: 'Sign In to Purchase',
    buyNow: 'Buy Now',
    signInRequired: 'Sign In Required',
    signInRequiredMessage: 'You need to sign in to purchase translation minutes.',
    signIn: 'Sign In',
    error: 'Error',
    checkoutError: 'Failed to start checkout. Please try again.',
    needHelpChoosing: 'Need help choosing? Contact Support',
    securePaymentNotice: 'Secure payment powered by Stripe. All purchases are final.',
    realtimeTranslationMinutes: 'minutes of real-time translation',
    voiceToVoiceTranslation: 'Voice-to-voice translation',
    translationHistorySaved: 'Translation history saved',
    minutesNeverExpire: 'Minutes never expire',
    
    // Other screens
    translator: 'Translator',
    realtimeTranslator: 'Real-time Translator',
  }
};

const LocalizationContext = createContext();

export const LocalizationProvider = ({ children }) => {
  const [appLanguage, setAppLanguage] = useState('ko'); // Default to Korean
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSavedLanguage();
  }, []);

  const loadSavedLanguage = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('appLanguage');
      if (savedLanguage) {
        setAppLanguage(savedLanguage);
      }
    } catch (error) {
      console.error('Failed to load app language:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const changeAppLanguage = async (languageCode) => {
    try {
      await AsyncStorage.setItem('appLanguage', languageCode);
      setAppLanguage(languageCode);
    } catch (error) {
      console.error('Failed to save app language:', error);
    }
  };

  const t = (key) => {
    return translations[appLanguage]?.[key] || translations.en[key] || key;
  };

  return (
    <LocalizationContext.Provider
      value={{
        appLanguage,
        changeAppLanguage,
        t,
        isLoading,
      }}
    >
      {children}
    </LocalizationContext.Provider>
  );
};

export const useLocalization = () => {
  const context = useContext(LocalizationContext);
  if (!context) {
    throw new Error('useLocalization must be used within LocalizationProvider');
  }
  return context;
};