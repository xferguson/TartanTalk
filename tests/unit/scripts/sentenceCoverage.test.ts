import { describe, expect, it } from 'vitest';
import type { Form, Sentence, Topic } from '../../../src/domain/types';
import { coverage, gaps, report, shortfall } from '../../../scripts/sentence-coverage';

const source = { ref: 'test', licence: 'CC BY-SA 4.0' };
const form = (id: string, person: Form['person']): Form => ({ kind: 'form', id, lexemeId: 'lex:aig', gd: id, en: id, person, tags: [], source, review: 'generated' });
const sentence = (id: string, tags: string[], itemIds: string[]): Sentence => ({
  kind: 'sentence',
  id,
  gd: id,
  en: id,
  altGd: [],
  tokens: itemIds.map((itemId) => ({ text: itemId, itemId })),
  pattern: 'x',
  tags,
  source,
  review: 'generated',
});

const topics: Topic[] = [{ id: 'love', name: 'Love', tags: ['topic:love', 'topic:feelings'] }];
const forms = [form('form:aig.1sg', '1sg'), form('form:aig.2sg', '2sg')];

describe('sentence coverage', () => {
  const sentences = [
    sentence('a', ['topic:love'], ['form:aig.1sg']),
    sentence('b', ['topic:feelings'], ['form:aig.1sg']),
    sentence('c', ['topic:weather', 'prep:aig'], ['form:aig.2sg']),
  ];
  const cells = coverage(topics, forms, sentences);

  it('counts on-topic sentences per form, for any of the topic tags', () => {
    expect(cells).toEqual([
      { topicId: 'love', formId: 'form:aig.1sg', count: 2 },
      { topicId: 'love', formId: 'form:aig.2sg', count: 0 },
    ]);
  });

  it('does not count an off-topic sentence', () => {
    expect(gaps(cells).map((c) => c.formId)).toEqual(['form:aig.2sg']);
  });

  it('totals the sentences still needed', () => {
    expect(shortfall(cells)).toBe(2);
    expect(shortfall(cells, 3)).toBe(4);
  });

  it('reports counts in person order and marks gaps', () => {
    const text = report(cells, forms);
    expect(text).toContain('  aig     2   0*');
    expect(text).toContain('1 of 2 cells below target; 2 sentences needed.');
  });
});
