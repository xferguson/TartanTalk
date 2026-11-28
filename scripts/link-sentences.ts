/**
 * Turn drafted sentences into content YAML with every token linked.
 *
 * Writing token links by hand for hundreds of sentences is slow and error-prone,
 * so drafts are plain lines and this script links each word: first by how the
 * same spelling is already linked in existing sentences, then by the lexicon,
 * then with lenition and t-/h-/n- prefixes removed. A word it cannot link, or
 * can link more than one way, is reported rather than guessed. Write
 * `word{lex:id}` to pick a link, or `word{-}` for an untracked word.
 *
 * Draft format:
 *   file: prep-love            (writes content/sentences/prep-love.yaml, ids sent:prep-love-NNN)
 *   tags: topic:love topic:feelings
 *   Fhuair mi litir bhuaithe. | I got a letter from him.
 *
 * Run: npm run link-sentences -- <draft> [<draft> ...]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse, stringify } from 'yaml';
import type { Form, Lexeme, Sentence, SentenceToken as Token } from '../src/domain/types';

export interface Lexicon {
  lexemes: readonly Lexeme[];
  forms: readonly Form[];
  sentences: readonly Sentence[];
}

export const SOURCE_REF =
  'AI draft, hand-built from Tartan Talk vocabulary to give every preposition form sentences in every topic (W-PREP-COVERAGE; see SOURCES.md#sentences)';

const PUNCTUATION = /^[.,?!;:"“”()]+$/;
const OVERRIDE = /^(.*)\{([^}]*)\}$/;

/** Splits a Gaelic sentence into word and punctuation tokens. Apostrophes and hyphens stay inside words. */
export function tokenize(gd: string): string[] {
  const out: string[] = [];
  for (const chunk of gd.trim().split(/\s+/)) {
    const lead = /^[“"(]+/.exec(chunk)?.[0] ?? '';
    const rest = chunk.slice(lead.length);
    // An override's braces are part of the word, so trailing punctuation is taken after them.
    const trail = /[.,?!;:"”)]+$/.exec(rest)?.[0] ?? '';
    const word = rest.slice(0, rest.length - trail.length);
    if (lead) out.push(lead);
    if (word) out.push(word);
    if (trail) out.push(trail);
  }
  return out;
}

const fold = (s: string) => s.normalize('NFC').toLowerCase().replace(/’/g, "'");

/** Spellings with lenition and initial-mutation prefixes removed, most specific first. */
function baseSpellings(word: string): string[] {
  const w = fold(word);
  const out = new Set<string>([w]);
  const unprefixed = w.replace(/^(t-|h-|n-|dh')/, '');
  out.add(unprefixed);
  for (const s of [...out]) {
    if (/^[bcdfgmpst]h/.test(s)) out.add(s[0] + s.slice(2));
  }
  return [...out];
}

export interface Linker {
  link(gd: string): { tokens: Token[]; problems: string[] };
}

export function createLinker(lexicon: Lexicon): Linker {
  const attested = new Map<string, Set<string>>();
  for (const s of lexicon.sentences) {
    for (const t of s.tokens) {
      if (t.itemId === null) continue;
      const key = fold(t.text);
      if (!attested.has(key)) attested.set(key, new Set());
      attested.get(key)?.add(t.itemId);
    }
  }
  const bySpelling = new Map<string, Set<string>>();
  for (const item of [...lexicon.lexemes, ...lexicon.forms]) {
    const key = fold(item.gd);
    if (!bySpelling.has(key)) bySpelling.set(key, new Set());
    bySpelling.get(key)?.add(item.id);
  }
  const known = new Set([...lexicon.lexemes, ...lexicon.forms].map((i) => i.id));
  const pos = new Map(lexicon.lexemes.map((l) => [l.id, l.pos]));

  const candidates = (word: string): string[] => {
    // Existing sentences sometimes link only one reading (ris as the bare ri), so exact spellings join in.
    const exact = new Set([...(attested.get(fold(word)) ?? []), ...(bySpelling.get(fold(word)) ?? [])]);
    if (exact.size > 0) return [...exact];
    for (const s of baseSpellings(word)) {
      const ids = bySpelling.get(s);
      if (ids) return [...ids];
    }
    return [];
  };

  return {
    link(gd) {
      const words = tokenize(gd);
      const problems: string[] = [];
      const options = words.map((w): { text: string; ids: (string | null)[] } => {
        if (PUNCTUATION.test(w)) return { text: w, ids: [null] };
        const o = OVERRIDE.exec(w);
        if (o) {
          const id = o[2] === '-' ? null : o[2];
          if (id !== null && !known.has(id)) problems.push(`"${o[1]}": unknown id ${id}`);
          return { text: o[1], ids: [id] };
        }
        return { text: w, ids: candidates(w) };
      });

      const isWord = (i: number) => i < options.length && !PUNCTUATION.test(options[i].text);
      const nextIds = (i: number) => (isWord(i) ? options[i].ids.filter((id): id is string => id !== null) : []);
      const tokens: Token[] = options.map(({ text, ids }, i) => {
        let pick = ids;
        if (ids.length > 1) pick = disambiguate(fold(text), ids as string[], i, nextIds(i + 1), pos);
        if (pick.length === 0) problems.push(`"${text}": no matching word; add it to the lexicon or write ${text}{lex:id}`);
        else if (pick.length > 1) problems.push(`"${text}": could be ${pick.join(' or ')}; write ${text}{id}`);
        return { text, itemId: pick[0] ?? null };
      });
      return { tokens, problems };
    },
  };
}

const NOUN_PHRASE_POS = new Set(['noun', 'article', 'numeral']);
const POSSESSIVES = new Set(['lex:mo', 'lex:do-your', 'lex:ar', 'lex:ur']);

/** Rules for the few spellings that stand for more than one word. */
function disambiguate(
  word: string,
  ids: string[],
  index: number,
  next: readonly string[],
  pos: ReadonlyMap<string, string>,
): string[] {
  const has = (id: string) => ids.includes(id);
  // The bare preposition takes a noun phrase after it; the pronominal form stands alone (leis i: "with him, her").
  const form = ids.find((id) => id.startsWith('form:'));
  if (form) {
    // Any reading counts: a' could be the article or the verbal particle until its own rule runs.
    const startsNounPhrase = next.some((id) => NOUN_PHRASE_POS.has(pos.get(id) ?? '') || POSSESSIVES.has(id));
    return startsNounPhrase ? ids.filter((id) => !id.startsWith('form:')) : [form];
  }
  if (word === "a'" && has('lex:ag') && has('lex:an')) return [next.some((id) => pos.get(id) === 'verb') ? 'lex:ag' : 'lex:an'];
  if ((word === 'an' || word === 'am') && has('lex:an-q')) return [index === 0 ? 'lex:an-q' : 'lex:an'];
  if (word === 'is' && has('lex:is') && has('lex:agus')) return [index === 0 ? 'lex:is' : 'lex:agus'];
  return ids;
}

const ABBREVIATION: Record<string, string> = { noun: 'N', adjective: 'ADJ', verb: 'V', article: 'art', adverb: 'ADV' };
const KEPT = new Set(['lex:tha', 'lex:bha', 'lex:is', 'lex:bidh', 'lex:chan', 'lex:eil', 'lex:a']);

/** A sentence's shape, so the session can avoid showing the same shape twice in a row. */
export function patternOf(tokens: readonly Token[], lexicon: Lexicon): string {
  const lex = new Map(lexicon.lexemes.map((l) => [l.id, l]));
  const forms = new Map(lexicon.forms.map((f) => [f.id, f]));
  const parts: string[] = [];
  for (const t of tokens) {
    if (t.itemId === null) continue;
    const f = forms.get(t.itemId);
    if (f) {
      parts.push(`${f.lexemeId.slice(4)}-P`);
      continue;
    }
    const l = lex.get(t.itemId);
    if (!l) continue;
    if (KEPT.has(l.id) || l.pos === 'preposition') parts.push(l.id.slice(4));
    else parts.push(ABBREVIATION[l.pos] ?? 'X');
  }
  return parts.join('-');
}

/** The preposition tags a sentence earns from the prepositions and forms it uses. */
export function prepTags(tokens: readonly Token[], lexicon: Lexicon): string[] {
  const forms = new Map(lexicon.forms.map((f) => [f.id, f]));
  const preps = new Set(lexicon.lexemes.filter((l) => l.pos === 'preposition').map((l) => l.id));
  const tags = new Set<string>();
  for (const t of tokens) {
    if (t.itemId === null) continue;
    const f = forms.get(t.itemId);
    if (f) tags.add(`prep:${f.lexemeId.slice(4)}`);
    else if (preps.has(t.itemId)) tags.add(`prep:${t.itemId.slice(4)}`);
  }
  return [...tags];
}

export interface Draft {
  file: string;
  tags: string[];
  lines: { gd: string; en: string; line: number }[];
}

export function parseDraft(text: string): { draft: Draft; problems: string[] } {
  const draft: Draft = { file: '', tags: [], lines: [] };
  const problems: string[] = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const header = /^(file|tags):\s*(.*)$/.exec(line);
    if (header) {
      if (header[1] === 'file') draft.file = header[2].trim();
      else draft.tags = header[2].trim().split(/\s+/);
      return;
    }
    const [gd, en, ...extra] = line.split('|').map((s) => s.trim());
    if (!gd || !en || extra.length > 0) problems.push(`line ${i + 1}: expected "gd | en"`);
    else draft.lines.push({ gd, en, line: i + 1 });
  });
  if (!/^[a-z0-9-]+$/.test(draft.file)) problems.push('missing or invalid "file:" header');
  if (!draft.tags.some((t) => t.startsWith('topic:'))) problems.push('"tags:" needs at least one topic tag');
  return { draft, problems };
}

/** Builds sentences for a draft, numbering on from `startAt` and skipping ones already in the lexicon. */
export function linkDraft(
  draft: Draft,
  lexicon: Lexicon,
  startAt = 1,
): { sentences: Sentence[]; problems: string[]; skipped: string[] } {
  const linker = createLinker(lexicon);
  const existing = new Set(lexicon.sentences.map((s) => fold(s.gd)));
  const sentences: Sentence[] = [];
  const problems: string[] = [];
  const skipped: string[] = [];
  let n = startAt;
  for (const { gd, en, line } of draft.lines) {
    const { tokens, problems: p } = linker.link(gd);
    const plain = tokens.map((t) => t.text).join(' ').replace(/ ([.,?!;:”)])/g, '$1').replace(/([“(]) /g, '$1');
    if (p.length > 0) {
      problems.push(...p.map((msg) => `line ${line} (${gd}): ${msg}`));
      continue;
    }
    if (existing.has(fold(plain))) {
      skipped.push(plain);
      continue;
    }
    existing.add(fold(plain));
    sentences.push({
      kind: 'sentence',
      id: `sent:${draft.file}-${String(n++).padStart(3, '0')}`,
      gd: plain,
      en,
      altGd: [],
      tokens,
      pattern: patternOf(tokens, lexicon),
      tags: [...new Set([...draft.tags, ...prepTags(tokens, lexicon)])],
      isIdiom: false,
      source: { ref: SOURCE_REF, licence: 'CC BY-SA 4.0' },
      review: 'generated',
    });
  }
  return { sentences, problems, skipped };
}

/** YAML entries in the content format: no `kind`, which comes from the folder. */
export function toYaml(sentences: readonly Sentence[]): string {
  const entries = sentences.map((s) => {
    const entry: Partial<Sentence> = { ...s };
    delete entry.kind;
    return entry;
  });
  return stringify(entries, { lineWidth: 0 });
}

function main(paths: string[]): void {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const gen = (name: string): unknown => JSON.parse(readFileSync(join(root, 'src/content/generated', `${name}.json`), 'utf8'));
  const lexicon: Lexicon = {
    lexemes: gen('lexemes') as Lexeme[],
    forms: gen('forms') as Form[],
    sentences: gen('sentences') as Sentence[],
  };
  let failed = false;
  for (const path of paths) {
    const { draft, problems: headerProblems } = parseDraft(readFileSync(path, 'utf8'));
    if (headerProblems.length > 0) {
      headerProblems.forEach((p) => console.error(`${path}: ${p}`));
      failed = true;
      continue;
    }
    const out = join(root, 'content/sentences', `${draft.file}.yaml`);
    const header = `# Sentences giving every preposition form examples in every topic (W-PREP-COVERAGE).\n# AI-generated (review: generated), built only from Tartan Talk vocabulary with scripts/link-sentences.ts.\n# Licence: CC BY-SA 4.0\n\n`;
    const before = existsSync(out) ? readFileSync(out, 'utf8') : header;
    const already = existsSync(out) ? ((parse(before) as unknown[] | null) ?? []).length : 0;
    const { sentences, problems, skipped } = linkDraft(draft, lexicon, already + 1);
    skipped.forEach((s) => console.warn(`${path}: skipped duplicate "${s}"`));
    if (problems.length > 0) {
      problems.forEach((p) => console.error(`${path}: ${p}`));
      failed = true;
      continue;
    }
    writeFileSync(out, before + (sentences.length > 0 ? toYaml(sentences) : ''));
    console.log(`${path}: wrote ${sentences.length} sentence(s) to ${out}`);
  }
  if (failed) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
