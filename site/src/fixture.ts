import type { Catalog } from './data';

/** A small catalog for the tests. */
export const catalog: Catalog = {
  marketplace: { name: 'market', description: '', repo: 'someone/market' },
  plugins: [
    {
      name: 'paved-path',
      version: '1.0.0',
      description: 'Technical skills',
      owner: 'someone',
      keywords: ['typescript'],
      license: 'MIT',
      homepage: null,
      repository: null,
      source: 'plugins/paved-path',
      dependencies: [],
      compatibility: [],
      artifacts: ['paved-path--skill--zod'],
      body: 'bodies/paved-path.md',
      search: 'A readme about housekeeping',
    },
  ],
  artifacts: [
    {
      id: 'paved-path--skill--zod',
      type: 'skill',
      name: 'zod',
      plugin: 'paved-path',
      description: 'Schema validation',
      source: 'plugins/paved-path/skills/zod/SKILL.md',
      invocation: 'paved-path:zod',
      body: 'bodies/paved-path--skill--zod.md',
      search: 'Prefer safeParse at the boundary',
    },
  ],
  releases: [{ plugin: 'paved-path', version: '1.0.0', date: null, released: false, notes: '' }],
  stats: { plugins: 1, agents: 0, skills: 1, commands: 0, hooks: 0, mcp: 0 },
};
