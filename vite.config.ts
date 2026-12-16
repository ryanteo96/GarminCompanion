import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { apiPlugin } from './tools/api-plugin.js';

export default defineConfig({
  plugins: [react(), apiPlugin()],
  // React and the router change far less often than the app, so they get their own file and stay cached across deploys.
  build: { rollupOptions: { output: { manualChunks: (id: string) => (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id) ? 'vendor' : undefined) } } },
  test: { include: ['tests/**/*.test.ts'] },
});
