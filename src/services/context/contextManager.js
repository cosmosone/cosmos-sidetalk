// Persist locally only; server context/history handled by Cosmos Gateway if needed
import AsyncStorage from '@react-native-async-storage/async-storage';

const CONTEXT_SIZE = 5; // Keep last 5 exchanges
const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // 5 minutes in milliseconds

class ContextManager {
  constructor() {
    this.contexts = new Map(); // language_pair -> context array
    this.lastActivity = new Map(); // language_pair -> timestamp
    this.timers = new Map(); // language_pair -> timeout ID
  }

  // Get or create context for a language pair
  getContext(languagePair) {
    if (!this.contexts.has(languagePair)) {
      this.contexts.set(languagePair, []);
    }
    return this.contexts.get(languagePair);
  }

  // Add an exchange to context
  addExchange(languagePair, sourceText, translatedText) {
    const context = this.getContext(languagePair);
    
    // Add new exchange
    context.push({
      source: sourceText,
      translated: translatedText,
      timestamp: Date.now(),
    });
    
    // Keep only last N exchanges
    if (context.length > CONTEXT_SIZE) {
      context.shift(); // Remove oldest
    }
    
    this.contexts.set(languagePair, context);
    this.updateActivity(languagePair);
    
    // Save to local storage for persistence
    this.saveContextLocally(languagePair, context);
  }

  // Update last activity and reset timer
  updateActivity(languagePair) {
    this.lastActivity.set(languagePair, Date.now());
    
    // Clear existing timer
    if (this.timers.has(languagePair)) {
      clearTimeout(this.timers.get(languagePair));
    }
    
    // Set new timer to clear context after inactivity
    const timer = setTimeout(() => {
      this.clearContext(languagePair);
    }, INACTIVITY_TIMEOUT);
    
    this.timers.set(languagePair, timer);
  }

  // Clear context for a language pair
  clearContext(languagePair) {
    this.contexts.delete(languagePair);
    this.lastActivity.delete(languagePair);
    
    if (this.timers.has(languagePair)) {
      clearTimeout(this.timers.get(languagePair));
      this.timers.delete(languagePair);
    }
    
    // Clear from local storage
    this.clearContextLocally(languagePair);
  }

  // Clear all contexts
  clearAllContexts() {
    for (const languagePair of this.contexts.keys()) {
      this.clearContext(languagePair);
    }
  }

  // Save context to local storage
  async saveContextLocally(languagePair, context) {
    try {
      const key = `context_${languagePair}`;
      await AsyncStorage.setItem(key, JSON.stringify(context));
    } catch (error) {
      console.error('Error saving context locally:', error);
    }
  }

  // Load context from local storage
  async loadContextLocally(languagePair) {
    try {
      const key = `context_${languagePair}`;
      const stored = await AsyncStorage.getItem(key);
      
      if (stored) {
        const context = JSON.parse(stored);
        
        // Check if context is still fresh (within inactivity timeout)
        const lastExchange = context[context.length - 1];
        if (lastExchange && Date.now() - lastExchange.timestamp < INACTIVITY_TIMEOUT) {
          this.contexts.set(languagePair, context);
          this.updateActivity(languagePair);
          return context;
        }
      }
    } catch (error) {
      console.error('Error loading context locally:', error);
    }
    
    return [];
  }

  // Clear context from local storage
  async clearContextLocally(languagePair) {
    try {
      const key = `context_${languagePair}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error clearing context locally:', error);
    }
  }

  // Persist context (local-only in this refactor)
  async persistToDatabase(_userId, languagePair) {
    try {
      const context = this.getContext(languagePair);
      await this.saveContextLocally(languagePair, context);
      return { success: true, message: 'Context saved locally' };
    } catch (error) {
      console.error('Error persisting context locally:', error);
      return { success: false, error: error.message };
    }
  }

  // Load context (local-only in this refactor)
  async loadFromDatabase(_userId, languagePair) {
    const context = await this.loadContextLocally(languagePair);
    return { success: true, context };
  }

  // Get formatted context for API calls
  getFormattedContext(languagePair, limit = CONTEXT_SIZE) {
    const context = this.getContext(languagePair);
    return context.slice(-limit); // Return last N exchanges
  }

  // Check if context is active
  isContextActive(languagePair) {
    if (!this.lastActivity.has(languagePair)) {
      return false;
    }
    
    const lastActivity = this.lastActivity.get(languagePair);
    return Date.now() - lastActivity < INACTIVITY_TIMEOUT;
  }

  // Get all active contexts
  getActiveContexts() {
    const active = [];
    
    for (const [languagePair, _] of this.contexts) {
      if (this.isContextActive(languagePair)) {
        active.push({
          languagePair,
          exchangeCount: this.contexts.get(languagePair).length,
          lastActivity: this.lastActivity.get(languagePair),
        });
      }
    }
    
    return active;
  }
}

// Export singleton instance
export const contextManager = new ContextManager();