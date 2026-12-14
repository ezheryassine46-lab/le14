import path from "path";
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  
  plugins: [react()], resolve: { dedupe: ["react", "react-dom"], alias: { "@": path.resolve(process.cwd(), "src") } },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'framer-motion', 'motion'],
          firebase: ['firebase/app', 'firebase/database'],
        },
      },
    },
  },
});

