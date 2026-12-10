import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cShape, BAR, LEG, DOT, toPath } from './src/logo-geom.js';

// The official CX mark as inline SVG. {{MARK:cls}} in any page or partial.
// The C and bar take currentColor (white on dark, black on light); dot and leg keep the logo red.
let markN = 0;
const markSVG = (cls) => {
  const id = 'cxg' + (++markN);
  return `<svg class="${cls}" viewBox="0 0 2000 1202" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF1A1A"/><stop offset=".45" stop-color="#C40008"/><stop offset="1" stop-color="#7A0000"/></linearGradient></defs><path fill="currentColor" d="${toPath(cShape(72))}${toPath(BAR)}"/><circle cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="url(#${id})"/><path fill="url(#${id})" d="${toPath(LEG)}"/></svg>`;
};

// Multi-page site. Shared header, footer and head tags live in partials/ and are
// stitched into each page at build time with <!--@include name-->.
const PAGES = ['index', 'about', 'history', 'advantages', 'methodology', 'partners', 'chairman', 'group', 'consulting', 'technologies', 'kodex3', 'foundation', 'farms', 'services', 'services-technology', 'services-business', 'services-consulting', 'services-capacity', 'services-agriculture', 'services-health', 'services-social', 'industries', 'work', 'contact'];

function includes() {
  const load = (name) => readFileSync(resolve(__dirname, 'partials', name + '.html'), 'utf8');
  return {
    name: 'covxess-includes',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        let out = html;
        for (let i = 0; i < 3 && out.includes('<!--@include'); i++) {
          out = out.replace(/<!--@include\s+([\w-]+)\s*-->/g, (_, n) => load(n));
        }
        return out.replace(/\{\{MARK:([\w -]+)\}\}/g, (_, c) => markSVG(c.trim()));
      }
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [includes()],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: Object.fromEntries(PAGES.map((p) => [p, resolve(__dirname, p + '.html')])) }
  }
});
