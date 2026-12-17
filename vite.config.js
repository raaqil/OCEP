import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  server: {
    proxy: {
      '/api': {
        target: process.env.OCEP_API_TARGET || 'http://localhost/OCEP',
        changeOrigin: true,
      },
      '/uploads': {
        target: process.env.OCEP_API_TARGET || 'http://localhost/OCEP',
        changeOrigin: true,
      },
    },
  },
});
