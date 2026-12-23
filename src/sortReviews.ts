// Home order for reviews: what still needs doing, soonest first, then everything
// else (handed in, or past due) with the most recent on top.

import type { StudentAssignment } from 'melda-shared';
import { dueLabel } from 'melda-shared/ui/tokens';

export function sortReviews(
  reviews: StudentAssignment[],
  now: number = Date.now(),
): StudentAssignment[] {
  const due = (r: StudentAssignment) => Date.parse(r.assignment.dueAt);
  const open = (r: StudentAssignment) => !r.submitted && !dueLabel(r.assignment.dueAt, now).closed;
  return [
    ...reviews.filter(open).sort((a, b) => due(a) - due(b)),
    ...reviews.filter((r) => !open(r)).sort((a, b) => due(b) - due(a)),
  ];
}
