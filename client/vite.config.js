import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  // jsPDF + html2canvas are loaded lazily (only when "Download PDF" is clicked),
  // so their large chunk never blocks the first page load.
  build: { chunkSizeWarningLimit: 1200 },
});
