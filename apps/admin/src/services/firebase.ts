import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const requiredEnvVars = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
} as const;

const ENV_KEY_MAP: Record<keyof typeof requiredEnvVars, string> = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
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
      `[AquaPure Admin] Missing or placeholder Firebase environment variable(s): ${missingKeys.join(', ')}. ` +
        'Add your Firebase Web SDK config to apps/admin/.env (see apps/admin/.env.example).'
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

export const app: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(getValidatedFirebaseConfig());

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
