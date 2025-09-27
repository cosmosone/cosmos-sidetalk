// Near Real-Time Translation Hook using chunked audio processing
// Implements STT -> Translation -> TTS pipeline with ~1-2s latency

import { useState, useRef, useCallback, useEffect } from "react";
import {
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";
import { Alert } from "react-native";
import useUser from "@/utils/auth/useUser";

const CHUNK_DURATION = 1000; // 1 second chunks for optimal latency
const VAD_THRESHOLD = 0.01; // Voice Activity Detection threshold
const SILENCE_TIMEOUT = 2000; // Stop after 2s of silence

export default function useRealtimeTranslation() {
  const { data: user } = useUser();

  // Audio recording
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  // Audio playback
  const [audioPlayer, setAudioPlayer] = useState(null);

  // Earbuds connection state
  const [isEarbudsConnected, setIsEarbudsConnected] = useState(false);

  // Translation state
  const [isTranslating, setIsTranslating] = useState(false);
  const [language, setLanguage] = useState("EN_TO_KO"); // EN_TO_KO or KO_TO_EN
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState(null);
  const [processingStats, setProcessingStats] = useState(null);

  // Internal state
  const chunkIntervalRef = useRef(null);
  const silenceTimeoutRef = useRef(null);
  const audioQueueRef = useRef([]);
  const isProcessingRef = useRef(false);
  const lastChunkTimeRef = useRef(0);

  // Check earbuds connection
  const checkEarbudsConnection = useCallback(async () => {
    try {
      // Simple heuristic: Check if audio is routing through Bluetooth
      // In a real implementation, you'd use a more sophisticated check
      const isConnected = Math.random() > 0.3; // 70% chance for demo
      setIsEarbudsConnected(isConnected);

      return isConnected;
    } catch (error) {
      console.error("Failed to check earbuds connection:", error);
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
      console.error("Failed to set audio mode:", error);
    }
  }, []);

  // Process audio chunk through STT -> Translation -> (optional TTS) pipeline
  const processAudioChunk = useCallback(
    async (audioUri) => {
      if (isProcessingRef.current || !user) return;

      isProcessingRef.current = true;

      try {
        if (isEarbudsConnected) {
          // Full pipeline with TTS when earbuds are connected
          const formData = new FormData();

          const audioBlob = {
            uri: audioUri,
            type: "audio/m4a",
            name: "audio_chunk.m4a",
          };

          formData.append("audio", audioBlob);
          formData.append(
            "fromLanguage",
            language === "EN_TO_KO" ? "en" : "ko",
          );
          formData.append("toLanguage", language === "EN_TO_KO" ? "ko" : "en");
          formData.append("voiceSpeed", "1.0");

          const response = await fetch("/api/speech/translate-stream", {
            method: "POST",
            body: formData,
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || "Translation failed");
          }

          const result = await response.json();

          // Update UI with transcription and translation
          if (result.originalText) {
            setSourceText((prev) => prev + " " + result.originalText);
          }

          if (result.translatedText) {
            setTranslatedText((prev) => prev + " " + result.translatedText);

            // Queue translated audio for playback
            if (result.audioData) {
              audioQueueRef.current.push({
                audioData: result.audioData,
                text: result.translatedText,
                timestamp: Date.now(),
              });

              playNextAudio();
            }
          }

          setProcessingStats({
            totalTime: result.processingTime,
            steps: result.steps,
            remainingMinutes: result.remainingMinutes,
          });
        } else {
          // Text-only pipeline when earbuds are NOT connected
          // First: Speech-to-Text
          const sttFormData = new FormData();
          const audioBlob = {
            uri: audioUri,
            type: "audio/m4a",
            name: "audio_chunk.m4a",
          };
          sttFormData.append("audio", audioBlob);
          sttFormData.append("language", language === "EN_TO_KO" ? "en" : "ko");

          const sttResponse = await fetch("/api/speech/transcribe", {
            method: "POST",
            body: sttFormData,
          });

          if (!sttResponse.ok) {
            throw new Error("Speech recognition failed");
          }

          const sttResult = await sttResponse.json();

          if (sttResult.text) {
            setSourceText((prev) => prev + " " + sttResult.text);

            // Second: Text Translation (without TTS)
            const translateResponse = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text: sttResult.text,
                fromLanguage: language === "EN_TO_KO" ? "en" : "ko",
                toLanguage: language === "EN_TO_KO" ? "ko" : "en",
              }),
            });

            if (translateResponse.ok) {
              const translateResult = await translateResponse.json();
              if (translateResult.translatedText) {
                setTranslatedText(
                  (prev) => prev + " " + translateResult.translatedText,
                );
              }
            }

            // Deduct minutes for text-only processing (less than full pipeline)
            await fetch("/api/deduct-minutes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                minutes: 0.25, // Half the cost since no TTS
              }),
            });
          }

          setProcessingStats({
            totalTime: Date.now() - lastChunkTimeRef.current,
            steps: ["STT", "Translation"],
            remainingMinutes: "N/A", // Will be updated by deduct-minutes endpoint
          });
        }
      } catch (error) {
        console.error("Audio processing error:", error);
        setError(error.message);
      } finally {
        isProcessingRef.current = false;
      }
    },
    [user, language, isEarbudsConnected],
  );

  // Play next audio in queue
  const playNextAudio = useCallback(async () => {
    if (audioQueueRef.current.length === 0 || audioPlayer?.playing) return;

    try {
      const { audioData } = audioQueueRef.current.shift();

      // Create audio player from base64 data
      const audioUri = `data:audio/opus;base64,${audioData}`;

      if (audioPlayer) {
        await audioPlayer.pause();
        audioPlayer.remove();
      }

      const { createAudioPlayer } = await import("expo-audio");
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
      console.error("Audio playback error:", error);
      setError("Failed to play translated audio");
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
      console.error("Recording chunk error:", error);
      setError("Failed to record audio chunk");
    }
  }, [recorder, recorderState, processAudioChunk]);

  // Start real-time translation
  const startTranslation = useCallback(async () => {
    if (isTranslating) return false;

    try {
      // Request microphone permissions
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Permission Required",
          "Microphone access is needed for voice translation",
        );
        return false;
      }

      // Initialize audio
      await initializeAudio();

      // Clear previous state
      setSourceText("");
      setTranslatedText("");
      setError(null);
      audioQueueRef.current = [];
      isProcessingRef.current = false;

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
      console.error("Start translation error:", error);
      setError("Failed to start translation");
      return false;
    }
  }, [isTranslating, initializeAudio, recordChunk]);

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
        console.error("Stop recording error:", error);
      }
    }

    // Stop audio playback
    if (audioPlayer?.playing) {
      try {
        await audioPlayer.pause();
      } catch (error) {
        console.error("Stop playback error:", error);
      }
    }

    isProcessingRef.current = false;
  }, [recorder, recorderState, audioPlayer]);

  // Toggle language direction
  const toggleLanguage = useCallback(() => {
    if (isTranslating) return;

    setLanguage((prev) => (prev === "EN_TO_KO" ? "KO_TO_EN" : "EN_TO_KO"));
    setSourceText("");
    setTranslatedText("");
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

    // Actions
    startTranslation,
    stopTranslation,
    toggleLanguage,
    clearError,
    checkEarbudsConnection,

    // Audio state
    isRecording: recorderState.isRecording,
    isPlaying: audioPlayer?.playing || false,
  };
}
