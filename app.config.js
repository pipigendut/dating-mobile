import 'dotenv/config';
import fs from 'fs';

const { APP_IDS, APP_LINK_PATHS } = require('./app-identity');

const APP_ENV = process.env.APP_ENV || 'development';

if (!process.env.EXPO_PUBLIC_WEB_URL) {
  throw new Error('EXPO_PUBLIC_WEB_URL is not set: add it to .env (see .env.example)');
}
const WEB_HOST = new URL(process.env.EXPO_PUBLIC_WEB_URL).host;

export default ({ config }) => ({
  ...config,
  name: APP_ENV === 'production' ? "Swipee" : "Swipee (BETA)",
  slug: "Swipee",
  scheme: "swipee",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  extra: {
    // Tags error reports (Sentry) with the build they come from.
    appEnv: APP_ENV,
    eas: {
      projectId: "5a781063-3b95-4175-948c-f72a74e0e2f8"
    }
  },
  splash: {
    image: "./assets/icon-splash.png",
    resizeMode: "cover",
    backgroundColor: "#df2c2c"
  },
  ios: {
    bundleIdentifier: APP_IDS.ios[APP_ENV],
    associatedDomains: [`applinks:${WEB_HOST}`],
    // Sign in with Apple (App Store Guideline 4.8: the app offers Google).
    usesAppleSignIn: true,
    googleServicesFile: fs.existsSync(APP_ENV === 'production' ? "./GoogleService-Info-prod.plist" : "./GoogleService-Info-dev.plist")
      ? (APP_ENV === 'production' ? "./GoogleService-Info-prod.plist" : "./GoogleService-Info-dev.plist")
      : undefined,
    infoPlist: {
      NSCameraUsageDescription: "Allow $(PRODUCT_NAME) to access your camera to take photos for face verification."
    }
  },
  android: {
    package: APP_IDS.android[APP_ENV],
    googleServicesFile: fs.existsSync(APP_ENV === 'production' ? "./google-services-prod.json" : "./google-services-dev.json")
      ? (APP_ENV === 'production' ? "./google-services-prod.json" : "./google-services-dev.json")
      : undefined,
    adaptiveIcon: {
      foregroundImage: "./assets/icon-splash.png",
      backgroundColor: "#df2c2c"
    },
    edgeToEdgeEnabled: true,
    softwareKeyboardLayoutMode: "resize",
    permissions: [
      "CAMERA",
      "RECORD_AUDIO",
      "POST_NOTIFICATIONS"
    ],
    intentFilters: [
      {
        // https links on the web app's domain open the app (App Links).
        action: "VIEW",
        autoVerify: true,
        data: APP_LINK_PATHS.map((p) =>
          p.endsWith('/*')
            ? { scheme: "https", host: WEB_HOST, pathPrefix: p.slice(0, -1) }
            : { scheme: "https", host: WEB_HOST, path: p }
        ),
        category: ["BROWSABLE", "DEFAULT"]
      },
      {
        action: "VIEW",
        data: [{ scheme: "swipee" }],
        category: ["BROWSABLE", "DEFAULT"]
      }
    ]
  },
  web: {
    favicon: "./assets/favicon.png"
  },
  plugins: [
    "./plugins/withNotifee",
    "./plugins/withFirebaseModularHeaders",
    ...(fs.existsSync(APP_ENV === 'production' ? "./google-services-prod.json" : "./google-services-dev.json")
      || fs.existsSync(APP_ENV === 'production' ? "./GoogleService-Info-prod.plist" : "./GoogleService-Info-dev.plist") ? [
      "@react-native-firebase/app",
      "@react-native-firebase/messaging",
    ] : []),
    [
      "expo-camera",
      {
        "cameraPermission": "Allow $(PRODUCT_NAME) to access your camera.",
        // Photos only (a selfie): no sound is recorded.
        "microphonePermission": false,
        "recordAudioAndroid": false
      }
    ],
    [
      "expo-location",
      {
        // Only while the app is in use: discovery needs the position when it shows people.
        "locationWhenInUsePermission": "Swipee uses your location to show you people nearby."
      }
    ],
    "@react-native-google-signin/google-signin",
    "expo-apple-authentication",
    // Uploads source maps and debug symbols at build time, so reports show
    // the real code. Needs SENTRY_AUTH_TOKEN (an EAS secret, never in the app).
    [
      "@sentry/react-native/expo",
      {
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        url: process.env.SENTRY_URL || "https://sentry.io/",
      }
    ],
    "expo-secure-store",
    "@maplibre/maplibre-react-native",
    [
      "expo-build-properties",
      {
        "android": {
          "minSdkVersion": 26,
          "compileSdkVersion": 36,
          "targetSdkVersion": 36,
          "buildToolsVersion": "36.0.0"
        },
        "ios": {
          "useModularHeaders": true
        }
      }
    ],
    "expo-asset"
  ]
});
