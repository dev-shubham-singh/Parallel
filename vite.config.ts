import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Writes the service worker with a precache list of the app shell and artwork.
function sw(): Plugin {
  return { name: 'sw', apply: 'build', closeBundle() {
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
    const files = walk('dist').map(f => f.slice(5)).filter(f => !/^audio\/(?!silence)|sw\.js$|\.woff$|cyrillic|greek|vietnamese/.test(f));
    const hash = createHash('sha1'); files.forEach(f => hash.update(f).update(readFileSync('dist/' + f)));
    const src = readFileSync('tools/sw.template.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...files]));
    writeFileSync('dist/sw.js', src);
  } };
}
export default defineConfig({ base: './', plugins: [react(), sw()] });
