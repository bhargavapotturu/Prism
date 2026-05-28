import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './src/manifest';

export default defineConfig({
  plugins: [crx({ manifest })],
  build: {
    // Emit source maps for easier debugging during development.
    sourcemap: true,
    // Ensure output goes to dist/.
    outDir: 'dist',
    // Don't clear the directory between builds — crxjs manages its own output.
    emptyOutDir: true,
  },
});
