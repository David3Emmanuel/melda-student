// Runnable check for plainText: markup goes, words and ordinary asterisks stay.
// No framework. `pnpm check:plaintext` (tsx).

import { plainText } from './plainText';

const cases: [string, string][] = [
  ['A **mole** counts particles: $N = nN_A$.', 'A mole counts particles: N = nNA.'],
  ['# Title\n\n- one\n- *two*', 'Title one two'],
  ['\\(2 \\times 3\\) and \\[\\frac{1}{2}\\]', '2 × 3 and 1/2'],
  ['2 * 3 * 4 is plain', '2 * 3 * 4 is plain'],
];
for (const [src, want] of cases) {
  const got = plainText(src);
  if (got !== want) throw new Error(`FAIL: ${JSON.stringify(src)} gave ${JSON.stringify(got)}`);
}
console.log(`All ${cases.length} plainText assertions passed.`);
