// Small per-student records kept on this device only: quiz answers in progress
// and the help already given for a lesson section. Keys carry the student's id
// because phones get shared, and a corrupt or missing value reads as null.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSession } from './store';

const keyFor = (kind: 'quiz' | 'help', id: string) =>
  `melda-${kind}-v1:${useSession.getState().user?.id ?? 'anon'}:${id}`;

export async function loadRecord<T>(kind: 'quiz' | 'help', id: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(kind, id));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Fire-and-forget: a full or blocked store must never interrupt studying. */
export function saveRecord(kind: 'quiz' | 'help', id: string, value: unknown): void {
  AsyncStorage.setItem(keyFor(kind, id), JSON.stringify(value)).catch(() => {});
}

export function clearRecord(kind: 'quiz' | 'help', id: string): void {
  AsyncStorage.removeItem(keyFor(kind, id)).catch(() => {});
}
