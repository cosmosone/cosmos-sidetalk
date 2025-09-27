import { cosmosFetch } from '../cosmos/client';

// Get user's remaining credits
export const getRemainingCredits = async () => {
  try {
    const res = await cosmosFetch('/api/v1/subscriptions/status', { method: 'GET' });
    const monthlyQuota = res?.data?.monthlyQuota ?? 0;
    const used = res?.data?.usedThisMonth ?? 0;
    const remainingTokens = Math.max(0, monthlyQuota - used);
    // Approximate minutes: assume ~15k tokens per minute speech processing equivalent
    const minutes = Math.floor(remainingTokens / 15000);
    return { minutes, success: true };
  } catch (error) {
    console.error('Error getting subscription status:', error);
    return { minutes: 0, success: false, error: error.message };
  }
};

// Deduct credits using FIFO
export const deductCredits = async (_userId, minutesToDeduct) => {
  try {
    // Convert minutes to token estimate and send to server for accounting via chat call metadata if needed.
    // For now, rely on server-side usage tracking. Return an optimistic remaining estimate from subscription status.
    const status = await getRemainingCredits();
    const remaining = Math.max(0, (status.minutes || 0) - minutesToDeduct);
    return { success: true, remainingMinutes: remaining };
  } catch (error) {
    console.error('Error deducting credits (approx):', error);
    return { success: false, error: error.message };
  }
};

// Add credits from purchase
export const addCredits = async (_userId, packageId, transactionId) => {
  try {
    // Purchases are handled by RevenueCat; server syncs entitlements. Nothing to do locally.
    return { success: true, creditsAdded: 0, transactionId };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get credit history
export const getCreditHistory = async () => {
  try {
    const res = await cosmosFetch('/api/v1/subscriptions/status', { method: 'GET' });
    return { success: true, history: [{ periodEnd: res?.data?.currentPeriodEnd, tier: res?.data?.tier }] };
  } catch (error) {
    console.error('Error getting subscription history:', error);
    return { success: false, error: error.message, history: [] };
  }
};

// Check and remove expired credits
export const cleanupExpiredCredits = async () => ({ success: true });

// Calculate minutes used for a duration (5 seconds = 0.5 minutes)
export const calculateMinutesUsed = (durationInSeconds) => {
  return Math.ceil(durationInSeconds / 5) * 0.5;
};