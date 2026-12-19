import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// One Vitest project. The tests run in workerd with the bindings of wrangler.jsonc (D-85).
export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' } })],
  test: {
    include: ['test/**/*.test.js'],
    setupFiles: ['./test/setup.js'],
    // The Workers Vitest plugin does not support V8 coverage (D-87).
    coverage: {
      provider: 'istanbul',
      include: ['src/**/*.js'],
    },
  },
});
