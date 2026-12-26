import { expect, test } from 'vitest';
import { artifactHref, parseHash, searchHref } from './router';

test('parses every route', () => {
  expect(parseHash('')).toEqual({ page: 'home' });
  expect(parseHash('#/')).toEqual({ page: 'home' });
  expect(parseHash('#/search')).toEqual({ page: 'search', q: '', type: null });
  expect(parseHash('#/search?q=zod&type=skill')).toEqual({ page: 'search', q: 'zod', type: 'skill' });
  expect(parseHash('#/plugin/a-b')).toEqual({ page: 'plugin', name: 'a-b' });
  expect(parseHash('#/artifact/a--skill--b')).toEqual({ page: 'artifact', id: 'a--skill--b' });
  expect(parseHash('#/whats-new')).toEqual({ page: 'whats-new' });
  expect(parseHash('#/getting-started')).toEqual({ page: 'getting-started' });
});

test('bad input does not throw', () => {
  for (const hash of ['#/plugin/%E0%A4%A', '#/plugin/', '#/plugin/a/b', '#/nope', '#section']) {
    expect(parseHash(hash)).toEqual({ page: 'not-found' });
  }
  expect(parseHash('#/search?q=100%&type=nope')).toEqual({ page: 'search', q: '100%', type: null });
});

test('links survive a round trip', () => {
  expect(parseHash(searchHref('a & b? #1 ', 'agent'))).toEqual({ page: 'search', q: 'a & b? #1 ', type: 'agent' });
  expect(parseHash(artifactHref('a b'))).toEqual({ page: 'artifact', id: 'a b' });
});
