import { useCallback, useState } from 'react';
import { loadText, TYPE_LABELS, useLoad, type Release, type Type } from './data';
import { Markdown, type MarkdownOptions } from './markdown';
import { pluginHref } from './router';

export function Command({ text, label = 'Copy command' }: { text: string; label?: string }) {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);
  async function copy() {
    setResult(null);
    try {
      await navigator.clipboard.writeText(text);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  }
  return (
    <div className="command">
      <code>{text}</code>
      <button type="button" onClick={copy}>
        {label}
      </button>
      <span role="status" className={result === 'failed' ? 'status warn' : 'status'}>
        {result === 'copied' && 'Copied'}
        {result === 'failed' && 'Could not copy. Select the command and copy it by hand.'}
      </span>
    </div>
  );
}

export const InstallCommand = ({ plugin, marketplace }: { plugin: string; marketplace: string }) => (
  <Command text={`/plugin install ${plugin}@${marketplace}`} label="Copy install" />
);

export const TypeBadge = ({ type }: { type: Type }) => <span className="badge">{TYPE_LABELS[type].one}</span>;

/** Text with `code` spans, for table cells taken from Markdown. */
export const InlineCode = ({ text }: { text: string }) => (
  <>{text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>
);

/** Marks the words of `text` that are in `terms`; words are split as MiniSearch does. */
export function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return text;
  const parts = text.split(/([\n\r\p{Z}\p{P}]+)/u);
  return <>{parts.map((part, i) => (terms.includes(part.toLowerCase()) ? <mark key={i}>{part}</mark> : part))}</>;
}

export const ReleaseState = ({ release }: { release: Release }) =>
  release.date ? (
    <span>
      Released <time dateTime={release.date}>{release.date}</time>
    </span>
  ) : (
    <span className="badge warn">Unreleased</span>
  );

export const ReleaseTitle = ({ release }: { release: Release }) => (
  <>
    <a href={pluginHref(release.plugin)}>{release.plugin}</a> {release.version}
  </>
);

export function LoadError({ what, retry }: { what: string; retry: () => void }) {
  return (
    <div role="alert" className="notice">
      <p>Could not load {what}. Check your connection and try again.</p>
      <button type="button" onClick={retry}>
        Try again
      </button>
    </div>
  );
}

export function Body({ path, ...options }: MarkdownOptions & { path: string }) {
  const [state, retry] = useLoad(useCallback(() => loadText(path), [path]));
  if (state.status === 'loading') return <p role="status">Loading…</p>;
  if (state.status === 'error') return <LoadError what="the text" retry={retry} />;
  return <Markdown source={state.value} {...options} />;
}
