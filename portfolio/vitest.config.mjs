import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Unit tests for pure helpers (no Supabase, no browser, no Next.js runtime).
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['app/**/*.test.js', 'lib/**/*.test.js'],
  },
});
