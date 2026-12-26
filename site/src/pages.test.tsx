import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { catalog } from './fixture';
import { ArtifactPage, PluginPage, SearchPage } from './pages';
import { createSearch } from './search';

const COMMAND = '/plugin install paved-path@market';

beforeEach(() => vi.stubGlobal('fetch', async () => new Response('text')));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubClipboard(writeText: () => Promise<void>) {
  const spy = vi.fn(writeText);
  vi.stubGlobal('navigator', { clipboard: { writeText: spy } });
  return spy;
}

test.each([
  ['plugin', <PluginPage catalog={catalog} plugin={catalog.plugins[0]} />],
  ['artifact', <ArtifactPage catalog={catalog} artifact={catalog.artifacts[0]} />],
])('Copy install on the %s page writes the exact command', async (_, page) => {
  const writeText = stubClipboard(async () => {});
  render(page);
  fireEvent.click(screen.getByRole('button', { name: 'Copy install' }));
  expect(await screen.findByText('Copied')).toBeTruthy();
  expect(writeText.mock.calls).toEqual([[COMMAND]]);
});

test('a failed copy asks to copy by hand', async () => {
  stubClipboard(() => Promise.reject(new Error('denied')));
  render(<PluginPage catalog={catalog} plugin={catalog.plugins[0]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy install' }));
  expect(await screen.findByText(/copy it by hand/)).toBeTruthy();
  expect(screen.getByText(COMMAND)).toBeTruthy();
});

test('search highlights matches and names the query when empty', () => {
  const search = createSearch(catalog);
  const { rerender } = render(<SearchPage catalog={catalog} search={search} q="zod" type={null} />);
  expect(screen.getByText('zod').tagName).toBe('MARK');
  rerender(<SearchPage catalog={catalog} search={search} q="<b>nope" type={null} />);
  expect(screen.getByText(/Nothing found/).textContent).toContain('“<b>nope”');
  expect(screen.getByRole('button', { name: 'Reset search' })).toBeTruthy();
});
