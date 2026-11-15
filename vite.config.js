import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// Versionsnummer aus package.json (Schema wie FilthyCasual.Fluchtpunkt, Protokoll in changes.md)
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  base: './', // relative Pfade: dist/ läuft auch in Unterordnern und per file-Server
  build: { outDir: 'dist', emptyOutDir: true },
  define: { __APP_VERSION__: JSON.stringify(version) },
});
