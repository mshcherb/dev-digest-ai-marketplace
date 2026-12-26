// The only module that renders Markdown and uses dangerouslySetInnerHTML.
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { githubUrl } from './data';

export interface MarkdownOptions {
  repo: string;
  /** Folder of the source file in the repository; relative URLs resolve against it. */
  dir: string;
}

/** The highest heading of a text becomes this level: pages use h1 and h2 themselves. */
const TOP_LEVEL = 3;

const isAbsolute = (url: string) => /^([a-z][a-z\d+.-]*:|\/\/)/i.test(url);

/** Resolves a repository URL; a leading "/" means the repository root, as on GitHub. */
function resolveUrl(url: string, { dir }: MarkdownOptions, base: string): string {
  if (isAbsolute(url)) return url;
  const { pathname, search, hash } = new URL(url, `https://repo.invalid/${dir}/`);
  return base + pathname.slice(1) + search + hash;
}

/** GitHub-style heading slug. */
const slugify = (text: string) =>
  text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replaceAll(' ', '-');

export function renderMarkdown(source: string, options: MarkdownOptions): string {
  const body = DOMPurify.sanitize(marked.parse(source, { async: false }), {
    RETURN_DOM: true,
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'iframe', 'source'],
    FORBID_ATTR: ['style', 'srcset', 'background', 'poster'],
  }) as HTMLElement;

  // From here on only URLs, ids and wrappers change; no new HTML is parsed.
  const seen = new Map<string, number>();
  const headings = [...body.querySelectorAll('h1, h2, h3, h4, h5, h6')];
  const levelOf = (heading: Element) => Number(heading.tagName[1]);
  const highest = Math.min(...headings.map(levelOf));
  for (const heading of headings) {
    const slug = slugify(heading.textContent ?? '');
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    const level = Math.min(6, levelOf(heading) - highest + TOP_LEVEL);
    const replacement = document.createElement(`h${level}`);
    replacement.id = count ? `${slug}-${count}` : slug;
    replacement.append(...heading.childNodes);
    heading.replaceWith(replacement);
  }
  for (const link of body.querySelectorAll('[href]')) {
    const href = link.getAttribute('href')!;
    if (href.startsWith('#')) continue;
    link.setAttribute('href', resolveUrl(href, options, githubUrl(options.repo, '')));
    link.setAttribute('rel', 'noopener');
  }
  for (const media of body.querySelectorAll('[src]')) {
    const raw = `https://raw.githubusercontent.com/${options.repo}/main/`;
    media.setAttribute('src', resolveUrl(media.getAttribute('src')!, options, raw));
  }
  for (const table of body.querySelectorAll('table')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'scroll';
    table.replaceWith(wrapper);
    wrapper.append(table);
  }
  return body.innerHTML;
}

/** Scrolls to a `#section` link's heading; the hash itself belongs to the router. */
function followAnchor(event: MouseEvent<HTMLDivElement>) {
  const href = (event.target as Element).closest('a')?.getAttribute('href');
  if (!href?.startsWith('#')) return;
  event.preventDefault();
  let id = href.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Keep the raw text
  }
  const target = [...event.currentTarget.querySelectorAll<HTMLElement>('[id]')].find((el) => el.id === id);
  if (!target) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView();
}

export function Markdown({ source, repo, dir }: MarkdownOptions & { source: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const html = useMemo(() => ({ __html: renderMarkdown(source, { repo, dir }) }), [source, repo, dir]);
  useEffect(() => {
    // Areas that scroll must be reachable by keyboard.
    for (const el of ref.current!.querySelectorAll<HTMLElement>('.scroll, pre')) {
      if (el.scrollWidth > el.clientWidth) el.tabIndex = 0;
    }
  }, [html]);
  return <div ref={ref} className="markdown" onClick={followAnchor} dangerouslySetInnerHTML={html} />;
}
