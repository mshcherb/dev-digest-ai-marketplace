import { expect, test } from 'vitest';
import { catalog } from './fixture';
import { createSearch } from './search';

const search = createSearch(catalog);
const names = (query: string) => search(query).map((hit) => hit.name);

test('finds a plugin and a nested skill', () => {
  expect(names('housekeeping')).toEqual(['paved-path']);
  expect(names('zod')).toEqual(['zod']);
  expect(names('safeparse')).toEqual(['zod']);
});

test('accepts prefixes and small typos', () => {
  expect(names('valid')).toEqual(['zod']);
  expect(names('typescrpt')).toEqual(['paved-path']);
});

test('an empty query lists everything and an unknown word nothing', () => {
  expect(names(' ')).toEqual(['paved-path', 'zod']);
  expect(names('kubernetes')).toEqual([]);
});
