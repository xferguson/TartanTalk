/**
 * Report which topic × preposition-form cells have too few sentences.
 *
 * A scarf that picks a topic and a preposition teaches every form of that
 * preposition. Each form needs on-topic sentences, or it is only ever seen as a
 * bare word. Off-topic sentences do not count.
 *
 * Run: npm run coverage [-- --topic love] [-- --target 2]
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Form, Sentence, Topic } from '../src/domain/types';

export const DEFAULT_TARGET = 2;
export const PERSONS = ['1sg', '2sg', '3sg-m', '3sg-f', '1pl', '2pl', '3pl'] as const;

export interface Cell {
  topicId: string;
  formId: string;
  count: number;
}

/** Sentence counts for every topic × form, counting a sentence when it carries one of the topic's tags. */
export function coverage(topics: readonly Topic[], forms: readonly Form[], sentences: readonly Sentence[]): Cell[] {
  const cells: Cell[] = [];
  for (const topic of topics) {
    const onTopic = sentences.filter((s) => s.tags.some((t) => topic.tags.includes(t)));
    for (const form of forms) {
      const count = onTopic.filter((s) => s.tokens.some((t) => t.itemId === form.id)).length;
      cells.push({ topicId: topic.id, formId: form.id, count });
    }
  }
  return cells;
}

export function gaps(cells: readonly Cell[], target = DEFAULT_TARGET): Cell[] {
  return cells.filter((c) => c.count < target);
}

/** Sentences still needed to bring every cell up to the target. */
export function shortfall(cells: readonly Cell[], target = DEFAULT_TARGET): number {
  return cells.reduce((sum, c) => sum + Math.max(0, target - c.count), 0);
}

/** One line per topic and preposition, counts in person order (1sg 2sg 3sg-m 3sg-f 1pl 2pl 3pl). */
export function report(cells: readonly Cell[], forms: readonly Form[], target = DEFAULT_TARGET): string {
  const preps = [...new Set(forms.map((f) => f.lexemeId))].sort();
  const byKey = new Map(cells.map((c) => [`${c.topicId}|${c.formId}`, c.count]));
  const formFor = new Map(forms.map((f) => [`${f.lexemeId}|${f.person}`, f.id]));
  const topicIds = [...new Set(cells.map((c) => c.topicId))];
  const lines = [`Sentences per form, by topic (target ${target}). Columns: ${PERSONS.join(' ')}. * marks a gap.`];
  for (const topicId of topicIds) {
    lines.push('', topicId);
    for (const prep of preps) {
      const counts = PERSONS.map((p) => {
        const id = formFor.get(`${prep}|${p}`);
        const n = id === undefined ? 0 : byKey.get(`${topicId}|${id}`) ?? 0;
        return `${n}${n < target ? '*' : ' '}`.padStart(4);
      });
      lines.push(`  ${prep.slice(4).padEnd(6)}${counts.join('')}`);
    }
  }
  const missing = gaps(cells, target);
  lines.push('', `${missing.length} of ${cells.length} cells below target; ${shortfall(cells, target)} sentences needed.`);
  return lines.join('\n');
}

function main(args: string[]): void {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const gen = (name: string): unknown => JSON.parse(readFileSync(join(root, 'src/content/generated', `${name}.json`), 'utf8'));
  const flag = (name: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const target = Number(flag('target') ?? DEFAULT_TARGET);
  const only = flag('topic');
  const topics = (gen('topics') as Topic[]).filter((t) => !only || t.id === only);
  const forms = gen('forms') as Form[];
  console.log(report(coverage(topics, forms, gen('sentences') as Sentence[]), forms, target));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
