import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/Present3K/',
  plugins: [react()],
  server: { port: 5173 },
});
