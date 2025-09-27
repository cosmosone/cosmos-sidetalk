import Purchases from 'react-native-purchases';
import { Platform } from 'react-native';
import { cosmosFetch } from '../cosmos/client';

// Initialize RevenueCat
export const initializeRevenueCat = async (userId) => {
  try {
    const apiKey = Platform.select({
      ios: process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY,
      android: process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY,
    });
    
    if (!apiKey) {
      throw new Error('RevenueCat API key not configured for this platform');
    }
    
    Purchases.configure({
      apiKey,
      appUserID: userId,
    });
    
    // Enable debug logs in development
    if (__DEV__) {
      Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
    }
    
    return { success: true };
  } catch (error) {
    console.error('RevenueCat initialization error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Get available packages
export const getPackages = async () => {
  try {
    const offerings = await Purchases.getOfferings();
    
    if (!offerings.current) {
      throw new Error('No offerings available');
    }
    
    const packages = offerings.current.availablePackages;
    
    // Map to our expected format
    const formattedPackages = packages.map(pkg => ({
      id: pkg.identifier,
      product: {
        identifier: pkg.product.identifier,
        price: pkg.product.price,
        priceString: pkg.product.priceString,
        currencyCode: pkg.product.currencyCode,
        title: pkg.product.title,
        description: pkg.product.description,
      },
      packageType: pkg.packageType,
    }));
    
    return {
      success: true,
      packages: formattedPackages,
    };
  } catch (error) {
    console.error('Error getting packages:', error);
    return {
      success: false,
      error: error.message,
      packages: [],
    };
  }
};

// Purchase a package
export const purchasePackage = async (packageId, userId) => {
  try {
    const offerings = await Purchases.getOfferings();
    const packageToPurchase = offerings.current?.availablePackages.find(
      pkg => pkg.identifier === packageId
    );
    
    if (!packageToPurchase) {
      throw new Error('Package not found');
    }
    
    // Make the purchase
    const { customerInfo, productIdentifier } = await Purchases.purchasePackage(packageToPurchase);
    
    // Get the transaction ID
    const transactionId = customerInfo.nonSubscriptionTransactions?.[0]?.transactionIdentifier;
    
    if (!transactionId) {
      throw new Error('Transaction ID not found');
    }
    
    // Notify server to sync subscription if needed (best-effort)
    try {
      await cosmosFetch('/api/v1/subscriptions/sync', { method: 'POST' });
    } catch (e) {
      // non-fatal
    }
    
    return {
      success: true,
      transactionId,
      creditsAdded: 0,
      customerInfo,
    };
  } catch (error) {
    // Check if user cancelled
    if (error.userCancelled) {
      return {
        success: false,
        cancelled: true,
        error: 'Purchase cancelled',
      };
    }
    
    console.error('Purchase error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Restore purchases
export const restorePurchases = async (userId) => {
  try {
    const customerInfo = await Purchases.restorePurchases();
    
    // Process non-consumable purchases if any
    const restoredTransactions = customerInfo.nonSubscriptionTransactions || [];
    
    if (restoredTransactions.length === 0) {
      return {
        success: true,
        message: 'No purchases to restore',
        restored: 0,
      };
    }
    
    // Here you might want to sync with your database
    // to ensure credits are properly restored
    
    return {
      success: true,
      message: `Restored ${restoredTransactions.length} purchases`,
      restored: restoredTransactions.length,
      transactions: restoredTransactions,
    };
  } catch (error) {
    console.error('Restore error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Get customer info
export const getCustomerInfo = async () => {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    
    return {
      success: true,
      customerInfo: {
        originalAppUserId: customerInfo.originalAppUserId,
        managementURL: customerInfo.managementURL,
        nonSubscriptionTransactions: customerInfo.nonSubscriptionTransactions,
      },
    };
  } catch (error) {
    console.error('Error getting customer info:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Request refund (Note: This is typically handled through app stores)
export const requestRefund = async (transactionId, reason) => {
  // This would typically integrate with your support system
  // or trigger an email to support with the refund request
  
  try {
    // Log refund request to your database
    const { error } = await supabase
      .from('refund_requests')
      .insert({
        transaction_id: transactionId,
        reason,
        requested_at: new Date().toISOString(),
        status: 'pending',
      });
    
    if (error) throw error;
    
    return {
      success: true,
      message: 'Refund request submitted. We will review it within 24 hours.',
    };
  } catch (error) {
    console.error('Refund request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};