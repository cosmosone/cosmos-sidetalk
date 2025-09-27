// New Real-Time Translation Hook using direct OpenAI integration
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { Alert } from 'react-native';
import { useAuth } from '../services/auth/authContext';
import { translateWithAudio } from '../services/translation/openai';
import { deductCredits, calculateMinutesUsed, getRemainingCredits } from '../services/database/credits';
import { contextManager } from '../services/context/contextManager';

const CHUNK_DURATION = 1000; // 1 second chunks for optimal latency
const VAD_THRESHOLD = 0.01; // Voice Activity Detection threshold
const SILENCE_TIMEOUT = 2000; // Stop after 2s of silence

export default function useRealtimeTranslationNew() {
  const { user } = useAuth();

  // Audio recording
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  // Audio playback
  const [audioPlayer, setAudioPlayer] = useState(null);

  // Earbuds connection state
  const [isEarbudsConnected, setIsEarbudsConnected] = useState(false);

  // Translation state
  const [isTranslating, setIsTranslating] = useState(false);
  const [language, setLanguage] = useState('EN_TO_KO'); // EN_TO_KO or KO_TO_EN
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState(null);
  const [processingStats, setProcessingStats] = useState(null);
  const [remainingMinutes, setRemainingMinutes] = useState(0);

  // Internal state
  const chunkIntervalRef = useRef(null);
  const silenceTimeoutRef = useRef(null);
  const audioQueueRef = useRef([]);
  const isProcessingRef = useRef(false);
  const lastChunkTimeRef = useRef(0);
  const sessionStartTimeRef = useRef(0);
  const totalSessionTimeRef = useRef(0);

  // Load remaining credits on mount and after deduction
  useEffect(() => {
    if (user?.id) {
      loadRemainingCredits();
    }
  }, [user]);

  const loadRemainingCredits = async () => {
    if (!user?.id) return;
    
    const result = await getRemainingCredits(user.id);
    if (result.success) {
      setRemainingMinutes(result.minutes);
    }
  };

  // Check earbuds connection
  const checkEarbudsConnection = useCallback(async () => {
    try {
      // In production, you'd implement actual Bluetooth detection
      // For now, we'll use a mock implementation
      const isConnected = Math.random() > 0.3; // 70% chance for demo
      setIsEarbudsConnected(isConnected);
      return isConnected;
    } catch (error) {
      console.error('Failed to check earbuds connection:', error);
      setIsEarbudsConnected(false);
      return false;
    }
  }, []);

  // Initialize earbuds check
  useEffect(() => {
    checkEarbudsConnection();
    
    // Check periodically
    const interval = setInterval(checkEarbudsConnection, 5000);
    return () => clearInterval(interval);
  }, [checkEarbudsConnection]);

  // Voice Activity Detection (simplified)
  const detectVoiceActivity = useCallback((audioLevel) => {
    return audioLevel > VAD_THRESHOLD;
  }, []);

  // Initialize audio mode for optimal recording/playback
  const initializeAudio = useCallback(async () => {
    try {
      await setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (error) {
      console.error('Failed to set audio mode:', error);
    }
  }, []);

  // Get language pair string
  const getLanguagePair = useCallback(() => {
    return language === 'EN_TO_KO' ? 'en-ko' : 'ko-en';
  }, [language]);

  // Process audio chunk through OpenAI pipeline
  const processAudioChunk = useCallback(
    async (audioUri) => {
      if (isProcessingRef.current || !user?.id) return;

      isProcessingRef.current = true;

      try {
        // Check if user has credits
        if (remainingMinutes <= 0) {
          throw new Error('Insufficient credits. Please purchase more minutes.');
        }

        const fromLang = language === 'EN_TO_KO' ? 'en' : 'ko';
        const toLang = language === 'EN_TO_KO' ? 'ko' : 'en';
        const languagePair = getLanguagePair();
        
        // Get context for this language pair
        const context = contextManager.getFormattedContext(languagePair);
        
        // Process through OpenAI pipeline
        const result = await translateWithAudio(
          audioUri,
          fromLang,
          toLang,
          context,
          user.preferences?.voice_speed || 1.0,
          isEarbudsConnected // Only generate TTS if earbuds connected
        );

        if (!result.success) {
          throw new Error(result.error || 'Translation failed');
        }

        // Update UI with transcription and translation
        if (result.originalText) {
          setSourceText(prev => prev + ' ' + result.originalText);
        }

        if (result.translatedText) {
          setTranslatedText(prev => prev + ' ' + result.translatedText);
          
          // Add to context manager
          contextManager.addExchange(
            languagePair,
            result.originalText,
            result.translatedText
          );

          // Queue translated audio for playback if available
          if (result.audioData && isEarbudsConnected) {
            audioQueueRef.current.push({
              audioData: result.audioData,
              text: result.translatedText,
              timestamp: Date.now(),
            });

            playNextAudio();
          }
        }

        // Update processing stats
        setProcessingStats({
          totalTime: result.processingTime,
          steps: result.steps,
          tokensUsed: result.tokensUsed,
        });

        // Track time for credit deduction
        totalSessionTimeRef.current = (Date.now() - sessionStartTimeRef.current) / 1000;
        
      } catch (error) {
        console.error('Audio processing error:', error);
        setError(error.message);
        
        // Don't deduct credits for failed translations
      } finally {
        isProcessingRef.current = false;
      }
    },
    [user, language, isEarbudsConnected, remainingMinutes, getLanguagePair]
  );

  // Play next audio in queue
  const playNextAudio = useCallback(async () => {
    if (audioQueueRef.current.length === 0 || audioPlayer?.playing) return;

    try {
      const { audioData } = audioQueueRef.current.shift();

      // Create audio player from base64 data
      const audioUri = `data:audio/mp3;base64,${audioData}`;

      if (audioPlayer) {
        await audioPlayer.pause();
        audioPlayer.remove();
      }

      const { createAudioPlayer } = await import('expo-audio');
      const newPlayer = createAudioPlayer(audioUri);
      setAudioPlayer(newPlayer);

      await newPlayer.play();

      // Auto-play next when this finishes
      const checkFinished = setInterval(() => {
        if (!newPlayer.playing && newPlayer.currentTime > 0) {
          clearInterval(checkFinished);
          playNextAudio(); // Play next in queue
        }
      }, 100);
    } catch (error) {
      console.error('Audio playback error:', error);
      setError('Failed to play translated audio');
    }
  }, [audioPlayer]);

  // Record audio chunk
  const recordChunk = useCallback(async () => {
    if (!recorder || isProcessingRef.current) return;

    try {
      // Record for CHUNK_DURATION
      await recorder.prepareToRecordAsync();
      recorder.record();

      setTimeout(async () => {
        if (recorderState.isRecording) {
          await recorder.stop();

          // Check voice activity (simplified - using recording time as proxy)
          const hasVoice = recorderState.currentTime > 0.1; // At least 100ms of audio

          if (hasVoice && recorder.uri) {
            lastChunkTimeRef.current = Date.now();
            await processAudioChunk(recorder.uri);
          }
        }
      }, CHUNK_DURATION);
    } catch (error) {
      console.error('Recording chunk error:', error);
      setError('Failed to record audio chunk');
    }
  }, [recorder, recorderState, processAudioChunk]);

  // Start real-time translation
  const startTranslation = useCallback(async () => {
    if (isTranslating) return false;

    try {
      // Check if user is authenticated
      if (!user?.id) {
        Alert.alert(
          'Authentication Required',
          'Please sign in to use translation services',
        );
        return false;
      }

      // Check credits
      const creditsResult = await getRemainingCredits(user.id);
      if (!creditsResult.success || creditsResult.minutes <= 0) {
        Alert.alert(
          'Insufficient Credits',
          'Please purchase more minutes to continue',
        );
        return false;
      }
      setRemainingMinutes(creditsResult.minutes);

      // Request microphone permissions
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert(
          'Permission Required',
          'Microphone access is needed for voice translation',
        );
        return false;
      }

      // Initialize audio
      await initializeAudio();

      // Load context from database
      const languagePair = getLanguagePair();
      await contextManager.loadFromDatabase(user.id, languagePair);

      // Clear previous state
      setSourceText('');
      setTranslatedText('');
      setError(null);
      audioQueueRef.current = [];
      isProcessingRef.current = false;
      sessionStartTimeRef.current = Date.now();
      totalSessionTimeRef.current = 0;

      setIsTranslating(true);

      // Start chunked recording loop
      chunkIntervalRef.current = setInterval(() => {
        recordChunk();
      }, CHUNK_DURATION);

      // Auto-stop after silence
      silenceTimeoutRef.current = setInterval(() => {
        const now = Date.now();
        if (now - lastChunkTimeRef.current > SILENCE_TIMEOUT) {
          stopTranslation();
        }
      }, 1000);

      return true;
    } catch (error) {
      console.error('Start translation error:', error);
      setError('Failed to start translation');
      return false;
    }
  }, [isTranslating, user, initializeAudio, recordChunk, getLanguagePair]);

  // Stop real-time translation
  const stopTranslation = useCallback(async () => {
    setIsTranslating(false);

    // Stop recording loop
    if (chunkIntervalRef.current) {
      clearInterval(chunkIntervalRef.current);
      chunkIntervalRef.current = null;
    }

    // Stop silence timeout
    if (silenceTimeoutRef.current) {
      clearInterval(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }

    // Stop current recording
    if (recorderState.isRecording) {
      try {
        await recorder.stop();
      } catch (error) {
        console.error('Stop recording error:', error);
      }
    }

    // Stop audio playback
    if (audioPlayer?.playing) {
      try {
        await audioPlayer.pause();
      } catch (error) {
        console.error('Stop playback error:', error);
      }
    }

    // Deduct credits for the session
    if (user?.id && totalSessionTimeRef.current > 0) {
      const minutesUsed = calculateMinutesUsed(totalSessionTimeRef.current);
      const deductResult = await deductCredits(user.id, minutesUsed);
      
      if (deductResult.success) {
        setRemainingMinutes(deductResult.remainingMinutes);
      }

      // Persist context to database
      const languagePair = getLanguagePair();
      await contextManager.persistToDatabase(user.id, languagePair);
    }

    isProcessingRef.current = false;
  }, [recorder, recorderState, audioPlayer, user, getLanguagePair]);

  // Toggle language direction
  const toggleLanguage = useCallback(() => {
    if (isTranslating) return;

    setLanguage(prev => (prev === 'EN_TO_KO' ? 'KO_TO_EN' : 'EN_TO_KO'));
    setSourceText('');
    setTranslatedText('');
  }, [isTranslating]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTranslation();
      if (audioPlayer) {
        audioPlayer.remove();
      }
    };
  }, [stopTranslation, audioPlayer]);

  // Simulate audio level for UI (from recording state)
  useEffect(() => {
    if (recorderState.isRecording) {
      const level = Math.min(recorderState.currentTime / CHUNK_DURATION, 1);
      setAudioLevel(level);
    } else {
      setAudioLevel(0);
    }
  }, [recorderState.isRecording, recorderState.currentTime]);

  return {
    // State
    isTranslating,
    language,
    sourceText,
    translatedText,
    audioLevel,
    error,
    processingStats,
    isEarbudsConnected,
    remainingMinutes,

    // Actions
    startTranslation,
    stopTranslation,
    toggleLanguage,
    clearError,
    checkEarbudsConnection,
    loadRemainingCredits,

    // Audio state
    isRecording: recorderState.isRecording,
    isPlaying: audioPlayer?.playing || false,
  };
}