import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Localhost only. The proxy forwards /api (REST) and /soap (SOAP) to the Node backend.
export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
      '/soap': 'http://127.0.0.1:4000',
    },
  },
});
