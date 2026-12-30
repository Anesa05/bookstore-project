import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    // The tests log in many times from one address
    env: { AUTH_RATE_LIMIT: '1000' },
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // All test files share one real database, so run them one at a time
    fileParallelism: false,
  },
});
