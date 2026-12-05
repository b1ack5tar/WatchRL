import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base path ensures seamless deployment to both root and GitHub Pages subpaths (/WatchRL/)
export default defineConfig({
  base: './',
  plugins: [react()],
});
