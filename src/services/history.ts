/**
 * history.ts  (BONUS: score history)
 * Saves the result of every finished game and loads past results for the History screen.
 *
 *  - Cloud: Firebase Cloud Firestore, collection "gameHistory" (one document per game).
 *  - Local: AsyncStorage on the phone — always written too, and used as a fallback
 *           when Firebase is not configured or the phone is offline.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDoc, collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { GameState } from '../game/types';
import { getDb } from './firebase';

const LOCAL_KEY = 'cardrush502:history';
const COLLECTION = 'gameHistory';
const TIMEOUT_MS = 8000;

export interface HistoryPlayer {
  name: string;
  isHuman: boolean;
  total: number;
  eliminatedInRound: number | null;
}

export interface GameRecord {
  id: string;
  playedAt: number; // milliseconds since 1970
  rounds: number;
  winnerName: string;
  humanWon: boolean;
  players: HistoryPlayer[];
}

export interface LoadResult {
  records: GameRecord[];
  source: 'cloud' | 'local';
  warning?: string;
}

/** Rejects if a network call hangs (e.g. no internet) so the UI never waits forever. */
function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Request timed out')), TIMEOUT_MS))]);
}

export function recordFromState(s: GameState): GameRecord {
  const winner = s.players.find(p => p.id === s.gameWinnerId);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    playedAt: Date.now(),
    rounds: s.round,
    winnerName: winner?.name ?? 'Unknown',
    humanWon: !!winner?.isHuman,
    players: s.players.map(p => ({ name: p.name, isHuman: p.isHuman, total: p.total, eliminatedInRound: p.eliminatedInRound })),
  };
}

async function readLocal(): Promise<GameRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    const list = raw ? (JSON.parse(raw) as GameRecord[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return []; // corrupted data should never crash the app
  }
}

/** Saves a finished game. Returns a short message for the UI describing where it was stored. */
export async function saveGame(record: GameRecord): Promise<string> {
  const local = await readLocal();
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify([record, ...local].slice(0, 100)));

  const db = getDb();
  if (!db) return 'Result saved on this device';
  try {
    await withTimeout(addDoc(collection(db, COLLECTION), record));
    return 'Result saved to Firebase ☁️';
  } catch (e) {
    return 'Saved on this device (Firebase unavailable)';
  }
}

export async function loadHistory(): Promise<LoadResult> {
  const db = getDb();
  if (db) {
    try {
      const snap = await withTimeout(getDocs(query(collection(db, COLLECTION), orderBy('playedAt', 'desc'), limit(50))));
      const records = snap.docs.map(d => ({ ...(d.data() as GameRecord), id: d.id }));
      return { records, source: 'cloud' };
    } catch (e) {
      return { records: await readLocal(), source: 'local', warning: 'Could not reach Firebase — showing games saved on this device.' };
    }
  }
  return { records: await readLocal(), source: 'local' };
}

export async function clearLocalHistory(): Promise<void> {
  await AsyncStorage.removeItem(LOCAL_KEY);
}
