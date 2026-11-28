import { describe, expect, it } from 'vitest';
import { loadContent } from '../../../src/content';

// Learners read `gd` and `en`, while exercises are built from the tokens. When an
// authoring script leaves link syntax in the text, "Tha blas math air.3sg-m." reaches the screen.
const joined = (texts: string[]) =>
  texts
    .join(' ')
    .replace(/ ([.,?!;:”)])/g, '$1')
    .replace(/([“(]) /g, '$1');

describe('shipped sentence text', () => {
  const { sentences } = loadContent();

  it('has no item ids or person codes in the Gaelic or English', () => {
    const leaked = sentences.filter((s) => /\b(lex|form):|\.(1|2|3)(sg|pl)/.test(`${s.gd} ${s.en}`)).map((s) => s.id);
    expect(leaked).toEqual([]);
  });

  it('spells the Gaelic exactly as its tokens', () => {
    const mismatched = sentences.filter((s) => joined(s.tokens.map((t) => t.text)) !== s.gd).map((s) => `${s.id}: ${s.gd}`);
    expect(mismatched).toEqual([]);
  });
});
