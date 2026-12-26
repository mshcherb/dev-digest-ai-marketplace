import { useCallback, useEffect, useState } from 'react';

export const TYPES = ['plugin', 'agent', 'skill', 'command', 'hook', 'mcp'] as const;
export type Type = (typeof TYPES)[number];
export type ArtifactType = Exclude<Type, 'plugin'>;

export interface Plugin {
  name: string;
  version: string;
  description: string;
  owner: string;
  keywords: string[];
  license: string | null;
  homepage: string | null;
  repository: string | null;
  source: string;
  dependencies: { name: string; version: string }[];
  compatibility: { component: string; version: string }[];
  artifacts: string[];
  body: string;
  search: string;
}

export interface Artifact {
  id: string;
  type: ArtifactType;
  name: string;
  plugin: string;
  description: string;
  source: string;
  invocation?: string;
  tools?: string[];
  model?: string;
  userOnly?: boolean;
  body: string;
  search: string;
}

export interface Release {
  plugin: string;
  version: string;
  date: string | null;
  released: boolean;
  notes: string;
}

export interface Catalog {
  marketplace: { name: string; description: string; repo: string };
  plugins: Plugin[];
  artifacts: Artifact[];
  releases: Release[];
  stats: Record<'plugins' | 'agents' | 'skills' | 'commands' | 'hooks' | 'mcp', number>;
}

export const TYPE_LABELS: Record<Type, { one: string; many: string; stat: keyof Catalog['stats'] }> = {
  plugin: { one: 'Plugin', many: 'Plugins', stat: 'plugins' },
  agent: { one: 'Agent', many: 'Agents', stat: 'agents' },
  skill: { one: 'Skill', many: 'Skills', stat: 'skills' },
  command: { one: 'Command', many: 'Commands', stat: 'commands' },
  hook: { one: 'Hook', many: 'Hooks', stat: 'hooks' },
  mcp: { one: 'MCP server', many: 'MCP servers', stat: 'mcp' },
};

export const githubUrl = (repo: string, path: string, kind: 'blob' | 'tree' = 'blob') =>
  `https://github.com/${repo}/${kind}/main/${path}`;

async function get(path: string): Promise<Response> {
  const response = await fetch(import.meta.env.BASE_URL + path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response;
}

export async function loadCatalog(): Promise<Catalog> {
  const [index, releases, stats] = await Promise.all(
    ['index.json', 'releases.json', 'stats.json'].map(async (path) => (await get(path)).json()),
  );
  return { ...index, releases, stats };
}

export const loadText = async (path: string) => (await get(path)).text();

type Loaded<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: T };

/** Runs `load` when it changes; `load` must be a stable function. */
export function useLoad<T>(load: () => Promise<T>): [Loaded<T>, () => void] {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setState({ status: 'loading' });
    load().then(
      (value) => current && setState({ status: 'ready', value }),
      () => current && setState({ status: 'error' }),
    );
    return () => {
      current = false;
    };
  }, [load, attempt]);
  return [state, useCallback(() => setAttempt((n) => n + 1), [])];
}
