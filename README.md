# Cosmos SideTalk Mobile App

Real-time English-Korean translation app with voice support for iOS and Android.
Now integrated with Cosmos Gateway REST API per CDD-002-002 (tRPC primary, REST secondary).

## Features

- 🎙️ Real-time speech-to-text translation
- 🌏 English ↔ Korean translation
- 🎧 Bluetooth earbuds support for hands-free operation
- 💳 Credit-based usage system
- 🔊 Text-to-speech output
- 📱 Native iOS and Android support

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac only) or Android Emulator
- Expo Go app on your phone (for device testing)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd cosmos-sidetalk
```

2. Install dependencies:
```bash
npm install
npm run postinstall
```

3. Configure environment (optional for local development):
```bash
# Create .env file with your backend URL
echo "API_URL=http://localhost:3000" > .env
```

## Development

Start the Expo development server:
```bash
npx expo start
```

Then:
- Press `i` to open iOS simulator
- Press `a` to open Android emulator  
- Scan QR code with Expo Go app on your phone

## Project Structure

```
cosmos-sidetalk/
├── src/
│   ├── app/              # App screens and navigation
│   ├── components/       # Reusable components
│   ├── contexts/         # React contexts (Theme, Translation)
│   └── utils/           # Utilities and hooks
├── assets/              # Images and static assets
├── polyfills/           # Platform-specific polyfills
├── patches/             # npm package patches
├── app.json            # Expo configuration
├── package.json        # Dependencies
└── tsconfig.json       # TypeScript configuration
```

## Building for Production

### Using EAS Build (Recommended)

1. Install EAS CLI:
```bash
npm install -g eas-cli
```

2. Configure EAS:
```bash
eas build:configure
```

3. Build for iOS:
```bash
eas build --platform ios
```

4. Build for Android:
```bash
eas build --platform android
```

### Local Build

For Android APK:
```bash
npx expo build:android -t apk
```

For iOS (Mac only):
```bash
npx expo build:ios -t archive
```

## Cosmos Gateway Integration

This app now calls Cosmos Gateway REST endpoints (per docs/design CDD-002-002):

- `POST /api/v1/ai/chat` for translation
- `POST /api/v1/ai/stt` for speech-to-text
- `POST /api/v1/ai/tts` for text-to-speech
- `GET  /api/v1/subscriptions/status` for subscription/quota

Environment (Expo):

```env
EXPO_PUBLIC_COSMOS_BASE_URL=https://cosmos-gateway.vercel.app
EXPO_PUBLIC_COSMOS_API_KEY=cgk_<your_app>_<env>_<key>
EXPO_PUBLIC_SUPABASE_URL=...           # if using Supabase auth/session
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
EXPO_PUBLIC_REVENUECAT_APPLE_KEY=...
EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY=...
```

## Key Technologies

- **React Native** - Cross-platform mobile framework
- **Expo** - Development platform and build service
- **Expo Router** - File-based navigation
- **Expo AV** - Audio/video recording and playback
- **NativeWind** - Tailwind CSS for React Native
- **Zustand** - State management
- **React Query** - Data fetching and caching

## Troubleshooting

### iOS Simulator Issues
- Make sure Xcode is installed and up to date
- Reset simulator: Device → Erase All Content and Settings

### Android Emulator Issues  
- Ensure Android Studio and emulator are properly configured
- Check that virtualization is enabled in BIOS

### Expo Issues
- Clear cache: `npx expo start -c`
- Reset Metro bundler: `npx expo start --clear`

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is proprietary and confidential.

## Support

For issues and questions, please open an issue in the repository.