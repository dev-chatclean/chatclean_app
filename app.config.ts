import { ConfigContext, ExpoConfig } from 'expo/config';

// ChatClean (CCV2-73): one EAS project for every build, so updates and builds share the same id.
const EAS_PROJECT_ID = process.env.EXPO_PUBLIC_PROJECT_ID || '50ff3743-3796-4263-93a0-cb67d648b68b';

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    name: 'ChatClean',
    slug: process.env.EXPO_PUBLIC_APP_SLUG || 'chatclean-app',
    version: '1.0.2',
    // ChatClean (CCV2-73): EAS Update only reaches builds of the same app version. A change in
    // native code needs a new version in the stores; a JavaScript fix goes out as an update.
    runtimeVersion: { policy: 'appVersion' },
    updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    scheme: 'chatwootapp',
    locales: { 'pt-BR': './locales/pt-BR.json' },
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'br.com.chatclean.app',
      infoPlist: {
        NSCameraUsageDescription:
          'ChatClean uses the camera so you can send photos and videos in conversations.',
        NSPhotoLibraryUsageDescription:
          'ChatClean uses your photo library so you can send images in conversations.',
        NSMicrophoneUsageDescription:
          'ChatClean uses the microphone so you can record voice messages.',
        NSAppleMusicUsageDescription:
          'ChatClean does not use Apple Music, but a system API may require this permission.',
        // ChatClean (CCV2-112): no voice calls, so no 'audio' or 'voip' background modes.
        UIBackgroundModes: ['fetch', 'remote-notification'],
        ITSAppUsesNonExemptEncryption: false,
      },
      // Please use the relative path to the google-services.json file
      googleServicesFile: process.env.EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE,
      entitlements: { 'aps-environment': 'production' },
      associatedDomains: ['applinks:chat.chatclean.com.br'],
    },
    android: {
      adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#FFFFFF' },
      package: 'br.com.chatclean.app',
      permissions: [
        'android.permission.CAMERA',
        'android.permission.RECORD_AUDIO',
        'android.permission.POST_NOTIFICATIONS',
      ],
      // ChatClean (CCV2-112): voice calls are not shipped (the chatwoot-calls module is excluded
      // from autolinking), so drop the call and overlay permissions Google Play restricts.
      blockedPermissions: [
        'android.permission.USE_FULL_SCREEN_INTENT',
        'android.permission.MANAGE_OWN_CALLS',
        'android.permission.FOREGROUND_SERVICE_MICROPHONE',
        'android.permission.SYSTEM_ALERT_WINDOW',
      ],
      // Please use the relative path to the google-services.json file
      googleServicesFile: process.env.EXPO_PUBLIC_ANDROID_GOOGLE_SERVICES_FILE,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'chat.chatclean.com.br',
              pathPrefix: '/app/accounts/',
              pathPattern: '/*/conversations/*',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
        {
          action: 'VIEW',
          data: [
            {
              scheme: 'chatwootapp',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      eas: {
        projectId: EAS_PROJECT_ID,
        storybookEnabled: process.env.EXPO_STORYBOOK_ENABLED,
      },
    },
    owner: 'chatcleancode',
    plugins: [
      'expo-font',
      'expo-image',
      'expo-status-bar',
      [
        'expo-splash-screen',
        {
          // ChatClean (CCV2-125/130): only the wordmark, at a set width. Android 12+ ignores the
          // full-screen image and squeezed the whole 1284x2778 picture into a 100dp box, so the
          // logo came out tiny. Android 12+ cuts the splash icon to a 192dp circle; at 186dp the
          // 848x160 wordmark's corners still sit inside it, the largest the system allows.
          image: './assets/splash-logo.png',
          imageWidth: 186,
          resizeMode: 'contain',
          backgroundColor: '#ffffff',
        },
      ],
      [
        'react-native-permissions',
        {
          iosPermissions: ['Camera', 'PhotoLibrary', 'MediaLibrary', 'Notifications', 'Microphone'],
        },
      ],
      [
        '@sentry/react-native',
        {
          url: 'https://sentry.io/',
          project: process.env.EXPO_PUBLIC_SENTRY_PROJECT_NAME,
          organization: process.env.EXPO_PUBLIC_SENTRY_ORG_NAME,
        },
      ],
      'expo-web-browser',
      '@config-plugins/react-native-webrtc',
      '@react-native-community/datetimepicker',
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // compileSdk/targetSdk 36 = Expo SDK 54 / RN 0.81 default (Android 16).
          // notifee (issue #808) needs compileSdk >= 35, satisfied by 36.
          android: {
            minSdkVersion: 24,
            compileSdkVersion: 36,
            targetSdkVersion: 36,
            enableProguardInReleaseBuilds: true,
          },
        },
      ],
      './with-ffmpeg-pod.js',
      './with-android-notification-channel.js',
      './with-android-no-screen-share.js',
      './with-notifee-maven-repo.js',
      './with-ios-modular-headers.js',
      './with-ios-scene-lifecycle.js',
    ],
  };
};
