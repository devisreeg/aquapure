import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const requiredEnvVars = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
} as const;

const ENV_KEY_MAP: Record<keyof typeof requiredEnvVars, string> = {
  apiKey: 'EXPO_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  storageBucket: 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'EXPO_PUBLIC_FIREBASE_APP_ID',
};

function getValidatedFirebaseConfig(): FirebaseOptions {
  const missingKeys = (Object.keys(requiredEnvVars) as Array<keyof typeof requiredEnvVars>)
    .filter((key) => {
      const value = requiredEnvVars[key];
      return !value || value.trim() === '' || value.startsWith('your_');
    })
    .map((key) => ENV_KEY_MAP[key]);

  if (missingKeys.length > 0) {
    throw new Error(
      `[AquaPure Mobile] Missing or placeholder Firebase environment variable(s): ${missingKeys.join(', ')}. ` +
        'Add your Firebase Web SDK config to apps/mobile/.env (see apps/mobile/.env.example).'
    );
  }

  return {
    apiKey: requiredEnvVars.apiKey!,
    authDomain: requiredEnvVars.authDomain!,
    projectId: requiredEnvVars.projectId!,
    storageBucket: requiredEnvVars.storageBucket!,
    messagingSenderId: requiredEnvVars.messagingSenderId!,
    appId: requiredEnvVars.appId!,
  };
}

const isNewApp = getApps().length === 0;

export const app: FirebaseApp = isNewApp
  ? initializeApp(getValidatedFirebaseConfig())
  : getApp();

function initMobileAuth(firebaseApp: FirebaseApp): Auth {
  try {
    return initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // Fast Refresh / HMR may re-evaluate this module after Auth is already initialized
    return getAuth(firebaseApp);
  }
}

export const auth: Auth = initMobileAuth(app);
export const db: Firestore = getFirestore(app);
