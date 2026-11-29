/**
 * firebaseConfig.ts
 * Paste the config of YOUR Firebase web app here
 * (Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → "Config").
 *
 * While the values still start with "YOUR_", the app keeps history on the device only (AsyncStorage),
 * so the game always runs even without Firebase.
 */
export const firebaseConfig = {
  apiKey: "AIzaSyDaSkev56fqakggrOf5FHffcUXSgLYOzAQ",
  authDomain: "card-rush-502.firebaseapp.com",
  projectId: "card-rush-502",
  storageBucket: "card-rush-502.firebasestorage.app",
  messagingSenderId: "379992211197",
  appId: "1:379992211197:web:fa5fad6c751fe315054894"
};


export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('YOUR_');
