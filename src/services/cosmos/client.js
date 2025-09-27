import { getStoredApiKey } from './authStorage';

export const BASE_URL = process.env.EXPO_PUBLIC_COSMOS_BASE_URL || 'https://cosmos-gateway.vercel.app';
const ENV_API_KEY = process.env.EXPO_PUBLIC_COSMOS_API_KEY;

export const authHeaders = async () => {
  const stored = await getStoredApiKey();
  const key = stored || ENV_API_KEY;
  if (!key) {
    throw new Error('Missing API key. Set EXPO_PUBLIC_COSMOS_API_KEY or store one via auth.');
  }
  return { 'X-API-Key': key };
};

export const cosmosFetch = async (path, init = {}) => {
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = await authHeaders();
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
      ...(init.headers || {}),
    },
  });
  const json = await safeJson(res);
  if (!res.ok || (json && json.success === false)) {
    const message = json?.error?.message || json?.message || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = json;
    throw error;
  }
  return json;
};

const safeJson = async (res) => {
  try {
    return await res.json();
  } catch (_) {
    return null;
  }
};


