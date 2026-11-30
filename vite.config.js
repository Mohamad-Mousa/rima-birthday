import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the built site work from any URL or sub-folder
// (Vercel, Netlify, GitHub Pages, Cloudflare Pages, or a plain file host).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
});
