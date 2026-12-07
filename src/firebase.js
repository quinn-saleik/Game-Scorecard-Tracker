// Firebase initialization for the Scorecard App.
//
// Fill in your Firebase project's config values in a `.env` file at the repo
// root (copy `.env.example` to `.env` and paste in the values from your
// Firebase project settings). See README.md for step-by-step setup.

import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);

// App Check: proves a request comes from this real site (via invisible reCAPTCHA
// v3) rather than a script that copied the public API key. Switched on only when
// VITE_APPCHECK_SITE_KEY is set, so the app runs exactly as before until you add
// the key. Keep Firebase's App Check in "Monitor" mode first and only "Enforce"
// once the dashboard shows verified traffic from everyone (see README).
// On localhost a debug token is printed in the browser console; register it under
// App Check > Apps > Manage debug tokens.
const appCheckSiteKey = import.meta.env.VITE_APPCHECK_SITE_KEY;
if (appCheckSiteKey) {
  try {
    if (import.meta.env.DEV) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn("App Check unavailable:", err);
  }
}
// Offline cache: games and players are kept on the phone (IndexedDB), so the app
// opens instantly, only downloads what changed, and keeps working when the wifi
// drops (writes queue and send themselves later; see data/writeSettle.js). If a
// browser won't allow it (some private modes), fall back to the plain online-only
// database, which is how the app worked before.
function openDb() {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (err) {
    console.warn("Offline cache unavailable, running online-only:", err);
    return getFirestore(app);
  }
}
export const db = openDb();
export const auth = getAuth(app);

// We use silent anonymous auth (no login screen for users) purely so
// Firestore security rules can require `request.auth != null`, which keeps
// the database from being wide open to anyone who finds the public API
// key. Nobody ever sees a sign-in prompt.
let readyResolve;
export const authReady = new Promise((resolve) => {
  readyResolve = resolve;
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    readyResolve(user);
  } else {
    signInAnonymously(auth).catch((err) => {
      console.error("Anonymous sign-in failed:", err);
    });
  }
});
