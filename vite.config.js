import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        signup: resolve(__dirname, 'signup.html'),
        thoughts: resolve(__dirname, 'thoughts.html'),
        thoughtsQr: resolve(__dirname, 'thoughts-qr.html'),
        wsAdmin: resolve(__dirname, 'ws-admin.html')
      }
    }
  }
});
