import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// FE chỉ gọi đường dẫn tương đối /api/v1/... và /ws.
// Khi dev, Vite proxy sang server Java ở cổng 8080 (bỏ qua khi VITE_USE_MOCK=true).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
