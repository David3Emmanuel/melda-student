// Card summaries are clamped to two lines, which only plain text supports, so
// Markdown and LaTeX markup is dropped rather than rendered there.
// Known limit: only common commands become symbols, the rest keep their name.

const SYMBOLS: Record<string, string> = {
  times: '×',
  cdot: '·',
  div: '÷',
  pm: '±',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  approx: '≈',
  to: '→',
  rightarrow: '→',
  pi: 'π',
  Delta: 'Δ',
  sqrt: '√',
};

const plainMath = (tex: string): string =>
  tex
    .replace(/\\(?:mathrm|text|mathbf)\s*\{([^{}]*)\}/g, '$1')
    .replace(/\\d?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1/$2')
    .replace(/\\[,;:!]/g, ' ')
    .replace(/\\([a-zA-Z]+)/g, (_, cmd: string) => SYMBOLS[cmd] ?? cmd)
    .replace(/[{}_]/g, '');

export const plainText = (src: string): string =>
  src
    .replace(
      /\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g,
      (_, a?: string, b?: string, c?: string, d?: string) => plainMath(a ?? b ?? c ?? d ?? ''),
    )
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/(?<![\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![\w*])/g, '$1')
    .replace(/^\s*(?:#{1,6}|[-*+])\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
