import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative Pfade: dist/ läuft auch in Unterordnern und per file-Server
  build: { outDir: 'dist', emptyOutDir: true },
});
