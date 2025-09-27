import { Platform } from 'react-native';

// Cosmos Gateway REST client (lightweight inline to avoid adding deps)
const COSMOS_BASE_URL = process.env.EXPO_PUBLIC_COSMOS_BASE_URL || 'https://cosmos-gateway.vercel.app';
const COSMOS_API_KEY = process.env.EXPO_PUBLIC_COSMOS_API_KEY;

const getAuthHeaders = () => {
  if (!COSMOS_API_KEY) {
    throw new Error('Missing EXPO_PUBLIC_COSMOS_API_KEY');
  }
  return { 'X-API-Key': COSMOS_API_KEY };
};

// Speech-to-Text using Whisper
export const transcribeAudio = async (audioUri, language = 'en') => {
  try {
    const audioFile = await uriToFile(audioUri);
    const form = new FormData();
    form.append('audio', audioFile);
    form.append('language', language === 'ko' ? 'ko' : 'en');

    const res = await fetch(`${COSMOS_BASE_URL}/api/v1/ai/stt`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: form,
    });
    if (!res.ok) {
      const err = await safeJson(res);
      throw new Error(err?.error?.message || `STT failed (${res.status})`);
    }
    const data = await res.json();
    return { text: data.data?.text || data.text || '', success: true };
  } catch (error) {
    console.error('Transcription error:', error);
    return {
      text: '',
      success: false,
      error: error.message,
    };
  }
};

// Text-to-Text Translation using GPT-4o-mini
export const translateText = async (text, fromLang, toLang, context = []) => {
  try {
    const systemPrompt = `You are a professional translator specializing in ${fromLang} to ${toLang} translation. Translate naturally and accurately. Return ONLY the translated text.`;
    const messages = [{ role: 'system', content: systemPrompt }];
    if (Array.isArray(context) && context.length > 0) {
      for (const exchange of context) {
        if (exchange?.source && exchange?.translated) {
          messages.push({ role: 'user', content: exchange.source });
          messages.push({ role: 'assistant', content: exchange.translated });
        }
      }
    }
    messages.push({ role: 'user', content: text });

    const res = await fetch(`${COSMOS_BASE_URL}/api/v1/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        messages,
        temperature: 0.3,
      }),
    });

    if (!res.ok) {
      const err = await safeJson(res);
      throw new Error(err?.error?.message || `Translation failed (${res.status})`);
    }
    const data = await res.json();
    const content = data?.data?.message?.content || data?.message?.content || '';
    const tokens = data?.data?.tokensUsed || data?.tokensUsed || 0;
    return { translatedText: String(content).trim(), success: true, tokensUsed: tokens };
  } catch (error) {
    console.error('Translation error:', error);
    return {
      translatedText: '',
      success: false,
      error: error.message,
    };
  }
};

// Text-to-Speech using TTS API
export const generateSpeech = async (text, language = 'en', voiceSpeed = 1.0) => {
  try {
    const voice = language === 'ko' ? 'ko_female_1' : 'en_male_1';
    const res = await fetch(`${COSMOS_BASE_URL}/api/v1/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        input: text,
        voice,
        speed: voiceSpeed,
        format: 'mp3',
      }),
    });
    if (!res.ok) {
      const err = await safeJson(res);
      throw new Error(err?.error?.message || `TTS failed (${res.status})`);
    }
    const blob = await res.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBase64 = arrayBufferToBase64(arrayBuffer);
    return { audioData: audioBase64, success: true };
  } catch (error) {
    console.error('TTS error:', error);
    return {
      audioData: null,
      success: false,
      error: error.message,
    };
  }
};

// Full translation pipeline
export const translateWithAudio = async (
  audioUri,
  fromLang,
  toLang,
  context = [],
  voiceSpeed = 1.0,
  withTTS = true
) => {
  const startTime = Date.now();
  const steps = [];
  
  try {
    // Step 1: Speech-to-Text
    steps.push({ step: 'STT', startTime: Date.now() });
    const transcriptionResult = await transcribeAudio(audioUri, fromLang);
    steps[0].endTime = Date.now();
    
    if (!transcriptionResult.success) {
      throw new Error(transcriptionResult.error || 'Transcription failed');
    }
    
    // Step 2: Translation
    steps.push({ step: 'Translation', startTime: Date.now() });
    const translationResult = await translateText(
      transcriptionResult.text,
      fromLang,
      toLang,
      context
    );
    steps[1].endTime = Date.now();
    
    if (!translationResult.success) {
      throw new Error(translationResult.error || 'Translation failed');
    }
    
    let audioData = null;
    
    // Step 3: Text-to-Speech (if earbuds connected)
    if (withTTS) {
      steps.push({ step: 'TTS', startTime: Date.now() });
      const ttsResult = await generateSpeech(
        translationResult.translatedText,
        toLang,
        voiceSpeed
      );
      steps[2].endTime = Date.now();
      
      if (ttsResult.success) {
        audioData = ttsResult.audioData;
      }
    }
    
    const totalTime = Date.now() - startTime;
    
    return {
      originalText: transcriptionResult.text,
      translatedText: translationResult.translatedText,
      audioData,
      processingTime: totalTime,
      steps: steps.map(s => ({
        ...s,
        duration: s.endTime - s.startTime,
      })),
      tokensUsed: translationResult.tokensUsed,
      success: true,
    };
  } catch (error) {
    console.error('Translation pipeline error:', error);
    return {
      originalText: '',
      translatedText: '',
      audioData: null,
      processingTime: Date.now() - startTime,
      steps,
      error: error.message,
      success: false,
    };
  }
};

// Helper function to convert URI to File object
const uriToFile = async (uri) => {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    return new File([blob], 'audio.m4a', { type: 'audio/m4a' });
  } else {
    // For React Native
    const response = await fetch(uri);
    const blob = await response.blob();
    return blob;
  }
};

// Helper function to convert ArrayBuffer to Base64
const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

const safeJson = async (res) => {
  try {
    return await res.json();
  } catch {
    return null;
  }
};