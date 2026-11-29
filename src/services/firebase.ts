/**
 * firebase.ts
 * Starts the Firebase app once and hands out the Firestore database.
 * React Native needs long-polling, because Firestore's default connection type
 * often fails on phones ("Could not reach Cloud Firestore backend").
 */
import { getApp, getApps, initializeApp } from 'firebase/app';
import { Firestore, initializeFirestore } from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from '../config/firebaseConfig';

let db: Firestore | null = null;

export function getDb(): Firestore | null {
  if (!isFirebaseConfigured) return null;
  if (!db) {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    db = initializeFirestore(app, { experimentalForceLongPolling: true });
  }
  return db;
}
