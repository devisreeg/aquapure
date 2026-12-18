# Firebase Setup Guide (AquaPure)

This project is designed to run on the **Firebase Spark (Free) Plan** using Firebase Authentication and Cloud Firestore.

## 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project named `aquapure` (or your preferred name).
2. Disable Google Analytics if not needed.

## 2. Enable Authentication
1. In **Build > Authentication > Sign-in method**, enable **Email/Password**.

## 3. Create Cloud Firestore
1. In **Build > Firestore Database**, click **Create database**.
2. Start in **production mode** and select a region close to your users (e.g., `asia-south1`).

## 4. Register Web App & Copy Credentials
1. In **Project Settings > General > Your apps**, register a Web app (`aquapure-web`).
2. Copy the `firebaseConfig` values into:
   - `apps/admin/.env` (using `VITE_FIREBASE_*` keys from `apps/admin/.env.example`)
   - `apps/mobile/.env` (using `EXPO_PUBLIC_FIREBASE_*` keys from `apps/mobile/.env.example`)

> Never commit `.env` files to Git.

## 5. Deploy Firestore Security Rules & Indexes
Install the Firebase CLI if you do not have it:
```bash
npm install -g firebase-tools
firebase login
```

From `firebase/`:
```bash
firebase use --add   # select your Firebase project
firebase deploy --only firestore:rules,firestore:indexes
```

## 6. Provision the First Admin User
For security, `firestore.rules` blocks client-side self-assignment of `role: "admin"`.
1. In **Authentication > Users**, add your admin user (email + password) and copy their **User UID**.
2. In **Firestore Database**, create a document at `users/<ADMIN_UID>` with:
   - `uid`: `"<ADMIN_UID>"`
   - `email`: `"admin@aquapure.example"`
   - `displayName`: `"AquaPure Admin"`
   - `phone`: `""`
   - `role`: `"admin"`
   - `dealerStatus`: `null`
   - `companyName`: `null`
   - `gstNumber`: `null`
   - `address`: `null`
   - `createdAt`: `<ISO timestamp>`
   - `updatedAt`: `<ISO timestamp>`
