import MiniSearch from 'minisearch';
import type { Catalog, Type } from './data';
import { artifactHref, pluginHref } from './router';

export interface Entry {
  id: string;
  type: Type;
  name: string;
  /** The plugin an artifact belongs to. */
  plugin?: string;
  description: string;
  href: string;
}

export interface Hit extends Entry {
  /** Words of the entry that matched, in lower case. */
  terms: string[];
}

export type Search = (query: string) => Hit[];

export function createSearch({ plugins, artifacts }: Pick<Catalog, 'plugins' | 'artifacts'>): Search {
  const entries = new Map<string, Entry>();
  const index = new MiniSearch({
    fields: ['name', 'keywords', 'description', 'plugin', 'text'],
    searchOptions: {
      boost: { name: 8, keywords: 3, description: 2 },
      prefix: true,
      fuzzy: (term) => (term.length > 3 ? 0.2 : false),
      combineWith: 'AND',
    },
  });
  for (const p of plugins) {
    const id = `plugin:${p.name}`;
    entries.set(id, { id, type: 'plugin', name: p.name, description: p.description, href: pluginHref(p.name) });
    index.add({ id, name: p.name, keywords: p.keywords.join(' '), description: p.description, text: p.search });
    for (const a of artifacts.filter((artifact) => artifact.plugin === p.name)) {
      entries.set(a.id, {
        id: a.id,
        type: a.type,
        name: a.name,
        plugin: a.plugin,
        description: a.description,
        href: artifactHref(a.id),
      });
      index.add({ id: a.id, name: a.name, description: a.description, plugin: a.plugin, text: a.search });
    }
  }
  return (query) => {
    if (!query.trim()) return [...entries.values()].map((entry) => ({ ...entry, terms: [] }));
    return index.search(query).map(({ id, terms }) => ({ ...entries.get(id)!, terms }));
  };
}
