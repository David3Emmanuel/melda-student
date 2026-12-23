// Runnable check for sortReviews: open work leads by due date, the rest follows
// newest first. No framework. `pnpm check:reviews` (tsx).

import type { StudentAssignment } from 'melda-shared';
import { sortReviews } from './sortReviews';

const NOW = Date.parse('2026-06-15T12:00:00Z');
const review = (id: string, days: number, submitted: boolean): StudentAssignment => ({
  assignment: {
    id,
    title: id,
    questions: [],
    dueAt: new Date(NOW + days * 86_400_000).toISOString(),
  },
  submitted,
  scorePct: submitted ? 50 : null,
});

const input = [
  review('old-done', -200, true),
  review('due-later', 5, false),
  review('missed', -3, false),
  review('done-early', 9, true),
  review('due-soon', 1, false),
];
const got = sortReviews(input, NOW)
  .map((r) => r.assignment.id)
  .join();
const want = 'due-soon,due-later,done-early,missed,old-done';
if (got !== want) throw new Error(`FAIL: got ${got}, want ${want}`);
if (input[0].assignment.id !== 'old-done') throw new Error('FAIL: the input was mutated');
console.log('All 2 sortReviews assertions passed.');
