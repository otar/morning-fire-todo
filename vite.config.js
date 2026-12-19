import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [cloudflare()],
  build: {
    // durable-events stores class names. A minified build, or a build without keepNames, can change them (D-76).
    minify: false,
    rolldownOptions: {
      output: { keepNames: true },
    },
  },
});
