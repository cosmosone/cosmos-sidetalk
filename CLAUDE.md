# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Cosmos SideTalk is a React Native/Expo mobile application for real-time English-Korean speech-to-text translation with credit-based usage tracking. Supports both full pipeline translation (STT → Translation → TTS) when earbuds are connected and text-only translation without earbuds.

## Commands

```bash
# Install dependencies and apply critical patches
npm install
npm run postinstall  # Applies 6 patches via patch-package

# Development
npx expo start               # Start development server
npx expo start --ios         # iOS simulator
npx expo start --android     # Android emulator
npx expo start --web         # Web browser (limited functionality)

# Build (using EAS Build)
eas build --platform ios --profile production
eas build --platform android --profile production
eas build --platform all --profile preview

# Clear cache and reset
npx expo start --clear       # Clear Metro bundler cache
npm run reset-project        # Full project reset
```

## Architecture

### Navigation Structure (Expo Router)
```
src/app/
├── _layout.jsx              # Root layout with all providers
├── index.jsx                # Redirects to /translator
├── translator.jsx           # Main translation screen
├── realtime-translator.jsx  # Real-time audio translation
├── settings.jsx             # User preferences & app settings
├── pricing.jsx              # Credit purchase & pricing
├── privacy.jsx              # Privacy policy
└── checkout-webview.jsx     # Payment processing WebView
```

### State Management Architecture

1. **Translation Context** (`src/contexts/TranslationContext.jsx`)
   - Central translation state and audio management
   - Earbuds connection detection
   - Mock translation with API fallback pattern
   - Settings persistence via AsyncStorage

2. **Theme Context** (`src/contexts/ThemeContext.jsx`)
   - WCAG AA compliant color schemes
   - System appearance detection
   - Font size accessibility (Large, Larger, Largest)

3. **Auth Store** (`src/utils/auth/authStore.js`)
   - Zustand store with SecureStore persistence
   - JWT token management
   - WebView-based OAuth flow integration

4. **React Query** for API data fetching
   - User minutes/credits tracking
   - Preferences caching
   - Optimistic updates

### Core Translation Pipeline

#### Audio Processing Flow
1. **Recording**: 1-second chunked audio capture via Expo AV
2. **Voice Activity Detection**: Simplified threshold-based detection
3. **Dual Pipeline Support**:
   - **With Earbuds**: Audio → STT → Translation → TTS → Playback
   - **Without Earbuds**: Audio → STT → Translation (text only)

#### Key Hooks
- `useRealtimeTranslation.js` - Manages entire translation pipeline
- `useHandleStreamResponse.js` - Handles streaming API responses
- `useTranslationMinutes.js` - Credit tracking with React Query
- `useLocalization.jsx` - i18n support for UI strings

### Platform-Specific Implementation

#### Polyfill System (`polyfills/`)
Comprehensive cross-platform compatibility layer:
- **Web polyfills**: WebView, Maps, SafeAreaView, SecureStore
- **Native polyfills**: Enhanced TextInput with platform-specific fixes
- **Shared polyfills**: Optimized Expo Image component

#### Metro Configuration
Complex module resolution with:
- Platform-specific aliases (`.web.js`, `.native.js`)
- Custom FileStore caching
- TypeScript path aliases (`@/*` → `src/*`)
- Error reporting integration

### API Integration

#### Translation Services
- `POST /api/translate` - Text translation
  - Body: `{ text, fromLanguage, toLanguage }`
  - Returns: `{ translatedText }`

- `POST /api/speech/tts` - Text-to-speech
  - Body: `{ text, language, voiceSpeed }`
  - Returns: `{ audioUrl }`

- `POST /api/speech/transcribe` - Speech-to-text
  - Body: Audio file (multipart)
  - Returns: `{ text }`

- `POST /api/speech/translate-stream` - Full pipeline streaming
  - Body: `{ text, fromLanguage, toLanguage }`
  - Returns: Server-sent events stream

#### Authentication & User Management
- `GET /api/auth/token` - Retrieve auth token
- `GET /api/auth/expo-web-success` - OAuth callback handler
- `GET /api/user-minutes` - Get remaining credits
- `POST /api/deduct-minutes` - Track usage

#### User Preferences
- `GET /api/preferences` - Fetch user settings
- `POST /api/preferences` - Update settings

## 🌌 Cosmos Gateway Integration

**IMPORTANT**: This app integrates with Cosmos Gateway API services. All backend communication must follow the official documentation patterns located at:

`D:\workspaces\cosmos-gateway\docs\guides\`

### Key Integration Requirements

1. **Authentication & User Registration**
   - Follow `authentication.md` for API key format: `cgk_{appIdentifier}_{environment}_{randomString}`
   - Use secure storage patterns from `mobile/android/native-kotlin.md` and `mobile/ios/native-swift.md`
   - Implement proper error handling for 401/403/429 responses

2. **AI Services Integration**
   - Base URL: `https://cosmos-gateway.vercel.app/api/v1`
   - Endpoints: `/ai/chat`, `/ai/transcribe`, `/ai/tts`
   - Follow request/response patterns from `quick-start.md`
   - Implement proper rate limiting and quota management

3. **Payment & Subscription (RevenueCat)**
   - Integration via RevenueCat for Google Play Store purchases
   - Follow patterns from `integration-patterns/revenuecat-setup.md`
   - Sync subscription status with Cosmos Gateway `/subscriptions` endpoint
   - Handle quota limits and upgrade flows

4. **React Native Specific Implementation**
   - Use secure keychain storage for API keys
   - Implement network security with HTTPS only
   - Follow error handling patterns for offline scenarios
   - Use proper request headers: `X-API-Key` and `Content-Type: application/json`

### Environment Configuration

```bash
# .env file (required)
API_URL=https://cosmos-gateway.vercel.app/api/v1

# For local development
API_URL=https://cosmos-gateway.vercel.app/api/v1
```

### Build Configuration

#### EAS Build Profiles (`eas.json`)
- **development**: Debug builds with dev client
- **preview**: Internal testing builds
- **production**: Store-ready builds with auto-increment

#### Critical Patches Applied
Six patches via patch-package fixing:
- Expo CLI type definitions
- Metro runtime source maps
- Expo Router navigation
- React Native safe area
- Expo camera preview
- React Native UI components

### Development Patterns

#### Audio Permissions
- Microphone access required for recording
- iOS: Configured in Info.plist
- Android: Permissions in app.json
- Runtime permission requests handled gracefully

#### Performance Optimizations
- Keep-awake during active translation
- Memoized components with React.memo
- Optimized re-renders with useCallback/useMemo
- Audio level monitoring with configurable intervals

#### Error Handling Strategy
- Network errors fallback to mock translations
- Graceful degradation for missing services
- User-friendly error messages with retry options
- Comprehensive error boundaries at route level

#### Accessibility Features
- WCAG AA color contrast compliance
- Configurable font sizes for readability
- Haptic feedback for user interactions
- Screen reader support via React Native APIs