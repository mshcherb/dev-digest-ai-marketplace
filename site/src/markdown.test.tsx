import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Markdown, renderMarkdown } from './markdown';

const options = { repo: 'o/r', dir: 'plugins/a/skills/b' };
const html = (source: string) => renderMarkdown(source, options);

afterEach(cleanup);

test('removes active content', () => {
  const out = html(
    [
      '<script>alert(1)</script>',
      '<img src="x.png" onerror="alert(1)">',
      '[link](javascript:alert(1)) <a href="JaVaScript:alert(1)">raw</a>',
      '<style>body{display:none}</style><form action="/x"><input></form><iframe src="https://e.com"></iframe>',
      '<p style="position:fixed">styled</p><svg onload="alert(1)"></svg>',
    ].join('\n\n'),
  );
  expect(out).not.toMatch(/<script|onerror|onload|javascript:|<style|style=|<form|<iframe|<svg/i);
  expect(out).toContain('styled');
});

test('resolves relative links and images against the source folder', () => {
  const blob = 'https://github.com/o/r/blob/main/';
  expect(html('[x](references/x.md#top)')).toContain(`href="${blob}plugins/a/skills/b/references/x.md#top"`);
  expect(html('[x](../../README.md)')).toContain(`href="${blob}plugins/a/README.md"`);
  expect(html('[x](/docs/x.md)')).toContain(`href="${blob}docs/x.md"`);
  expect(html('![x](img/x.png)')).toContain('src="https://raw.githubusercontent.com/o/r/main/plugins/a/skills/b/img/x.png"');
});

test('keeps external links and adds rel', () => {
  expect(html('[x](https://e.com/a?b=1)')).toContain('<a href="https://e.com/a?b=1" rel="noopener">');
});

test('headings get GitHub-style ids and levels below the page headings', () => {
  const out = html('## My `code` & more!\n\n### Same\n\n### Same');
  expect(out).toContain('<h3 id="my-code--more">');
  expect(out).toContain('<h4 id="same">');
  expect(out).toContain('<h4 id="same-1">');
});

test('a section link scrolls and does not change the route', () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  window.location.hash = '#/plugin/a';
  render(<Markdown source={'[go](#part-two)\n\n## Part two'} {...options} />);
  const notPrevented = fireEvent.click(screen.getByText('go'));
  expect(notPrevented).toBe(false);
  expect(scroll.mock.contexts[0]).toBe(screen.getByRole('heading', { name: 'Part two' }));
  expect(window.location.hash).toBe('#/plugin/a');
});
