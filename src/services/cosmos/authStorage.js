import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cosmos_api_key';

export const getStoredApiKey = async () => {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const setStoredApiKey = async (apiKey) => {
  try {
    if (!apiKey) {
      await AsyncStorage.removeItem(KEY);
    } else {
      await AsyncStorage.setItem(KEY, apiKey);
    }
  } catch {
    // ignore storage errors
  }
};


