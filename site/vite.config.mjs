import { existsSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const INDEX_FILES = ['index.json', 'releases.json', 'stats.json', 'bodies'];

export default defineConfig(({ command }) => {
  const missing = INDEX_FILES.filter((file) => !existsSync(join(import.meta.dirname, 'public', file)));
  if (command === 'build' && missing.length > 0) {
    throw new Error(`site/public is missing ${missing.join(', ')}. Run "npm run build:index" in the repository root first.`);
  }
  return {
    base: '/dev-digest-ai-marketplace/',
    plugins: [react()],
    test: { environment: 'jsdom' },
  };
});
