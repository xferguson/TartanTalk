import { describe, expect, it } from 'vitest';
import type { Form, Lexeme, Sentence } from '../../../src/domain/types';
import { createLinker, linkDraft, parseDraft, patternOf, tokenize, toYaml, type Lexicon } from '../../../scripts/link-sentences';

const source = { ref: 'test', licence: 'CC BY-SA 4.0' };
const lex = (id: string, gd: string, pos: Lexeme['pos']): Lexeme => ({ kind: 'lexeme', id, gd, en: gd, pos, tags: [], source, review: 'generated' });
const form = (id: string, lexemeId: string, gd: string): Form => ({ kind: 'form', id, lexemeId, gd, en: gd, tags: [], source, review: 'generated' });

const lexicon: Lexicon = {
  lexemes: [
    lex('lex:tha', 'tha', 'verb'),
    lex('lex:faigh', 'faigh', 'verb'),
    lex('lex:mi', 'mi', 'pronoun'),
    lex('lex:bata', 'bàta', 'noun'),
    lex('lex:litir', 'litir', 'noun'),
    lex('lex:air', 'air', 'preposition'),
    lex('lex:an', 'an', 'article'),
    lex('lex:ag', 'ag', 'particle'),
    lex('lex:seinn', 'seinn', 'verb'),
    lex('lex:sneachda', 'sneachda', 'noun'),
  ],
  forms: [form('form:air.3sg-m', 'lex:air', 'air'), form('form:bho.3sg-m', 'lex:bho', 'bhuaithe'), form('form:aig.1sg', 'lex:aig', 'agam')],
  sentences: [
    {
      kind: 'sentence',
      id: 'sent:x-001',
      gd: 'Fhuair mi bàta.',
      en: 'I got a boat.',
      altGd: [],
      tokens: [
        { text: 'Fhuair', itemId: 'lex:faigh' },
        { text: 'mi', itemId: 'lex:mi' },
        { text: 'bàta', itemId: 'lex:bata' },
        { text: '.', itemId: null },
      ],
      pattern: 'V-P-N',
      tags: ['topic:sea-boats'],
      source,
      review: 'generated',
    } satisfies Sentence,
    {
      kind: 'sentence',
      id: 'sent:x-002',
      gd: "a' a'",
      en: 'attests both readings of a',
      altGd: [],
      tokens: [
        { text: "a'", itemId: 'lex:ag' },
        { text: "a'", itemId: 'lex:an' },
      ],
      pattern: 'x',
      tags: ['topic:sea-boats'],
      source,
      review: 'generated',
    } satisfies Sentence,
  ],
};

describe('tokenize', () => {
  it('splits words from punctuation and keeps apostrophes and hyphens inside words', () => {
    expect(tokenize("Tha mi a' seinn an t-sneachda?")).toEqual(['Tha', 'mi', "a'", 'seinn', 'an', 't-sneachda', '?']);
  });

  it('keeps an override with its word', () => {
    expect(tokenize('Tha e{lex:e}.')).toEqual(['Tha', 'e{lex:e}', '.']);
  });
});

describe('createLinker', () => {
  const linker = createLinker(lexicon);

  it('links a spelling the way existing sentences link it', () => {
    expect(linker.link('Fhuair mi litir bhuaithe.').tokens.map((t) => t.itemId)).toEqual([
      'lex:faigh',
      'lex:mi',
      'lex:litir',
      'form:bho.3sg-m',
      null,
    ]);
  });

  it('links a lenited noun to its lexeme', () => {
    expect(linker.link('bhàta').tokens[0].itemId).toBe('lex:bata');
  });

  it('links a t- prefixed noun to its lexeme', () => {
    expect(linker.link('t-sneachda').tokens[0].itemId).toBe('lex:sneachda');
  });

  it("reads a' before a verb as ag, and otherwise as the article", () => {
    expect(linker.link("Tha mi a' seinn").tokens[2].itemId).toBe('lex:ag');
  });

  it('reads air at the end of a phrase as the pronominal form, and before a noun as the preposition', () => {
    expect(linker.link('Tha litir air.').tokens[2].itemId).toBe('form:air.3sg-m');
    expect(linker.link('Tha litir air bàta.').tokens[2].itemId).toBe('lex:air');
  });

  it("reads air before a' and a noun as the preposition", () => {
    expect(linker.link("Tha litir air a' bhàta.").tokens[2].itemId).toBe('lex:air');
  });

  it('reads a form followed by a pronoun as the form', () => {
    expect(linker.link('Tha air mi.').tokens[1].itemId).toBe('form:air.3sg-m');
  });

  it('offers a form even when existing sentences only link that spelling to the bare preposition', () => {
    const mislinked: Lexicon = {
      ...lexicon,
      sentences: [{ ...lexicon.sentences[0], tokens: [{ text: 'air', itemId: 'lex:air' }] }],
    };
    expect(createLinker(mislinked).link('Tha litir air.').tokens[2].itemId).toBe('form:air.3sg-m');
  });

  it('reports an unknown word instead of guessing', () => {
    const { problems } = linker.link('Tha cnoc agam.');
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('"cnoc"');
  });

  it('uses an override, and reports an override to an unknown id', () => {
    expect(linker.link('cnoc{lex:bata}').tokens[0]).toEqual({ text: 'cnoc', itemId: 'lex:bata' });
    expect(linker.link('cnoc{-}').tokens[0]).toEqual({ text: 'cnoc', itemId: null });
    expect(linker.link('cnoc{lex:nope}').problems[0]).toContain('unknown id');
  });
});

describe('parseDraft and linkDraft', () => {
  const text = ['file: prep-sea', 'tags: topic:sea-boats', '# a comment', 'Fhuair mi litir bhuaithe. | I got a letter from him.', 'Fhuair mi bàta. | I got a boat.'].join('\n');

  it('reads headers and lines', () => {
    const { draft, problems } = parseDraft(text);
    expect(problems).toEqual([]);
    expect(draft.file).toBe('prep-sea');
    expect(draft.tags).toEqual(['topic:sea-boats']);
    expect(draft.lines).toHaveLength(2);
  });

  it('requires a file name, a topic tag, and gd | en lines', () => {
    expect(parseDraft('Tha | x | y').problems).toHaveLength(3);
  });

  it('numbers sentences on, adds prep tags, and skips sentences that already exist', () => {
    const { sentences, skipped, problems } = linkDraft(parseDraft(text).draft, lexicon, 4);
    expect(problems).toEqual([]);
    expect(skipped).toEqual(['Fhuair mi bàta.']);
    expect(sentences).toHaveLength(1);
    expect(sentences[0]).toMatchObject({
      id: 'sent:prep-sea-004',
      gd: 'Fhuair mi litir bhuaithe.',
      tags: ['topic:sea-boats', 'prep:bho'],
      pattern: 'V-X-N-bho-P',
      review: 'generated',
    });
  });

  it('writes YAML without the kind field', () => {
    const yaml = toYaml(linkDraft(parseDraft(text).draft, lexicon).sentences);
    expect(yaml).toContain('id: sent:prep-sea-001');
    expect(yaml).not.toContain('kind:');
  });
});

describe('patternOf', () => {
  it('keeps tha and prepositions, abbreviates parts of speech, and marks forms', () => {
    const tokens = createLinker(lexicon).link('Tha bàta agam.').tokens;
    expect(patternOf(tokens, lexicon)).toBe('tha-N-aig-P');
  });
});
