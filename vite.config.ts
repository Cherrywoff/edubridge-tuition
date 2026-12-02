import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: {
      '/sb': {
        target: 'https://dofeuevgnctascfjiygk.supabase.co',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/sb/, ''),
      },
    },
  },
  preview: {
    proxy: {
      '/sb': {
        target: 'https://dofeuevgnctascfjiygk.supabase.co',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/sb/, ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
