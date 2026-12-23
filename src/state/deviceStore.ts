// Small per-student records kept on this device only: quiz answers in progress, the
// help already given for a lesson section, and questions asked about a lesson. Keys carry the student's id
// because phones get shared, and a corrupt or missing value reads as null.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSession } from './store';

type Kind = 'quiz' | 'help' | 'ask';

const keyFor = (kind: Kind, id: string) =>
  `melda-${kind}-v1:${useSession.getState().user?.id ?? 'anon'}:${id}`;

export async function loadRecord<T>(kind: Kind, id: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(kind, id));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Fire-and-forget: a full or blocked store must never interrupt studying. */
export function saveRecord(kind: Kind, id: string, value: unknown): void {
  AsyncStorage.setItem(keyFor(kind, id), JSON.stringify(value)).catch(() => {});
}

export function clearRecord(kind: Kind, id: string): void {
  AsyncStorage.removeItem(keyFor(kind, id)).catch(() => {});
}
