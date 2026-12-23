// On-device transcript for "Study with MELDA". Each lesson keeps its own short
// Q&A history so a student can scroll back over what they asked - but only on
// this device: the server answers statelessly and never stores the transcript.
//
// Stored through deviceStore, whose keys carry the student's id: phones get shared,
// and one student must not see another's questions. The pure appendTurn is the piece
// worth testing.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadRecord, saveRecord } from './deviceStore';

export interface AskTurn {
  question: string;
  answer: string;
}

// Keep the last N turns per lesson. Enough to scroll back a whole study session,
// bounded so a chatty student can't grow one device key without limit.
export const HISTORY_CAP = 20;

/** Append a turn and keep only the last `cap` - pure, so it's the tested core. */
export function appendTurn(
  history: AskTurn[],
  turn: AskTurn,
  cap: number = HISTORY_CAP,
): AskTurn[] {
  return [...history, turn].slice(-cap);
}

/** This student's saved transcript for a lesson, or [] when absent or corrupt. */
export async function loadHistory(lessonId: string): Promise<AskTurn[]> {
  // The old key was shared by everyone on the phone, so its questions can't be
  // matched to a student: clear it rather than show it.
  AsyncStorage.removeItem(`melda-ask-v1:${lessonId}`).catch(() => {});
  const saved = await loadRecord<AskTurn[]>('ask', lessonId);
  return Array.isArray(saved) ? saved : [];
}

/** Persist this lesson's transcript. Fire-and-forget from the reader. */
export function saveHistory(lessonId: string, history: AskTurn[]): void {
  saveRecord('ask', lessonId, history);
}
