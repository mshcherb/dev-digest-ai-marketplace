import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { LoadError } from './components';
import { loadCatalog, useLoad, type Catalog } from './data';
import { ArtifactPage, GettingStartedPage, HomePage, NotFoundPage, PluginPage, SearchPage, WhatsNewPage } from './pages';
import { parseHash, useHash, type Route } from './router';
import { createSearch, type Search } from './search';

const REPO_URL = 'https://github.com/mshcherb/dev-digest-ai-marketplace';
const SITE_NAME = 'dev-digest-ai-marketplace';
const NAV = [
  ['search', 'Search'],
  ['whats-new', 'What’s new'],
  ['getting-started', 'Getting started'],
] as const;

function resolvePage(route: Route, catalog: Catalog, search: Search): { title: string; content: ReactNode } {
  switch (route.page) {
    case 'home':
      return { title: '', content: <HomePage catalog={catalog} /> };
    case 'search':
      return {
        title: route.q ? `Search: ${route.q}` : 'Search',
        content: <SearchPage catalog={catalog} search={search} q={route.q} type={route.type} />,
      };
    case 'whats-new':
      return { title: 'What’s new', content: <WhatsNewPage catalog={catalog} /> };
    case 'getting-started':
      return { title: 'Getting started', content: <GettingStartedPage catalog={catalog} /> };
    case 'plugin': {
      const plugin = catalog.plugins.find((p) => p.name === route.name);
      if (plugin) return { title: plugin.name, content: <PluginPage key={plugin.name} catalog={catalog} plugin={plugin} /> };
      break;
    }
    case 'artifact': {
      const artifact = catalog.artifacts.find((a) => a.id === route.id);
      if (artifact) return { title: artifact.name, content: <ArtifactPage key={artifact.id} catalog={catalog} artifact={artifact} /> };
      break;
    }
  }
  return { title: 'Page not found', content: <NotFoundPage /> };
}

function Page({ catalog, hash }: { catalog: Catalog; hash: string }) {
  const search = useMemo(() => createSearch(catalog), [catalog]);
  const { title, content } = resolvePage(parseHash(hash), catalog, search);
  const ref = useRef<HTMLDivElement>(null);
  const path = hash.split('?')[0];
  const lastPath = useRef(path);

  useEffect(() => {
    document.title = title ? `${title} – ${SITE_NAME}` : SITE_NAME;
  }, [title]);

  // Only a change of page moves the focus, not the first load or typing in the search.
  useEffect(() => {
    if (lastPath.current === path) return;
    lastPath.current = path;
    window.scrollTo(0, 0);
    const target = ref.current!.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current!.querySelector('h1')!;
    if (target.tagName === 'H1') target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }, [path]);

  return <div ref={ref}>{content}</div>;
}

export function App() {
  const hash = useHash();
  const [state, retry] = useLoad(loadCatalog);
  const main = useRef<HTMLElement>(null);
  const { page } = parseHash(hash);
  return (
    <>
      <button type="button" className="skip" onClick={() => main.current?.focus()}>
        Skip to content
      </button>
      <header>
        <a href="#/" className="brand">
          {SITE_NAME}
        </a>
        <nav aria-label="Main">
          {NAV.map(([target, label]) => (
            <a key={target} href={`#/${target}`} aria-current={page === target ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
      </header>
      <main ref={main} tabIndex={-1}>
        {state.status === 'loading' && <p role="status">Loading the catalog…</p>}
        {state.status === 'error' && <LoadError what="the catalog" retry={retry} />}
        {state.status === 'ready' && <Page catalog={state.value} hash={hash} />}
      </main>
      <footer>
        <a href={REPO_URL} rel="noopener">
          Repository on GitHub
        </a>
      </footer>
    </>
  );
}
