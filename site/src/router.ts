import { useSyncExternalStore } from 'react';
import { TYPES, type Type } from './data';

export type Route =
  | { page: 'home' | 'whats-new' | 'getting-started' | 'not-found' }
  | { page: 'search'; q: string; type: Type | null }
  | { page: 'plugin'; name: string }
  | { page: 'artifact'; id: string };

export function parseHash(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split(/\?(.*)/s);
  if (path === '' || path === '/') return { page: 'home' };
  if (path === '/whats-new') return { page: 'whats-new' };
  if (path === '/getting-started') return { page: 'getting-started' };
  if (path === '/search') {
    const params = new URLSearchParams(query);
    const type = TYPES.find((t) => t === params.get('type')) ?? null;
    return { page: 'search', q: params.get('q') ?? '', type };
  }
  const match = /^\/(plugin|artifact)\/([^/]+)$/.exec(path);
  if (match) {
    try {
      const value = decodeURIComponent(match[2]);
      return match[1] === 'plugin' ? { page: 'plugin', name: value } : { page: 'artifact', id: value };
    } catch {
      // Malformed percent-encoding
    }
  }
  return { page: 'not-found' };
}

export const pluginHref = (name: string) => `#/plugin/${encodeURIComponent(name)}`;
export const artifactHref = (id: string) => `#/artifact/${encodeURIComponent(id)}`;

export function searchHref(q: string, type: Type | null = null): string {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (type) params.set('type', type);
  const query = params.toString();
  return query ? `#/search?${query}` : '#/search';
}

/** Changes the URL without a history entry and notifies synchronously, so a controlled input keeps its caret. */
export function replaceHash(hash: string): void {
  history.replaceState(null, '', hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);
