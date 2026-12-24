import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer, defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { siteConfig } from './site.config.ts';
import { APP_NAME } from './src/i18n/appName.ts';
import type * as OnboardingModule from './src/screens/Onboarding/Onboarding.tsx';
import { packsOn } from './src/config/flags.ts';

const CSP =
  "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'none'";

/** Only in the build: the dev server needs inline scripts for hot reload. */
const csp = (): Plugin => ({
  name: 'lernpfad-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
      injectTo: 'head-prepend',
    },
  ],
});
const title = (): Plugin => ({
  name: 'lernpfad-title',
  transformIndexHtml: () => [{ tag: 'title', children: APP_NAME, injectTo: 'head' }],
});
/**
 * Writes the page a new family sees into index.html, so it shows before the app has loaded.
 * public/boot.js decides who sees it, and the app removes it. Its buttons are off until then.
 */
const startPage = (): Plugin => ({
  name: 'lernpfad-start-page',
  apply: 'build',
  async transformIndexHtml() {
    const vite = await createServer({
      configFile: false,
      logLevel: 'error',
      plugins: [react()],
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
    });
    try {
      const { Onboarding } = (await vite.ssrLoadModule(
        '/src/screens/Onboarding/Onboarding.tsx',
      )) as typeof OnboardingModule;
      const ignore = () => undefined;
      const page = createElement(Onboarding, { onCreated: ignore, onRestored: ignore });
      return [
        {
          tag: 'fieldset',
          attrs: { id: 'start', disabled: true },
          children: renderToStaticMarkup(page),
          injectTo: 'body-prepend',
        },
      ];
    } finally {
      await vite.close();
    }
  },
});
/**
 * Response headers in the format of Cloudflare's static hosting. Pages keep its default there:
 * the browser asks for a new version on each visit.
 */
const HEADERS = `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
/schemas/*
  Access-Control-Allow-Origin: *
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
const headers = (): Plugin => ({
  name: 'lernpfad-headers',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: '_headers', source: HEADERS });
  },
});
/** Search engines should not list a site without an owner, such as staging. */
const noindex = (): Plugin => ({
  name: 'lernpfad-noindex',
  transformIndexHtml: () =>
    siteConfig.owner
      ? []
      : [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }],
});
const legalWarning = (): Plugin => ({
  name: 'lernpfad-legal',
  apply: 'build',
  buildEnd() {
    for (const [name, value] of Object.entries(siteConfig))
      if (!value.trim())
        this.warn(`site.config.ts: "${name}" is empty. Set its build variable before publishing.`);
    // Only Cloudflare builds the public site: it must never go out with an empty imprint.
    if (process.env.WORKERS_CI && !siteConfig.owner.trim())
      this.error('LERNPFAD_OWNER is missing. The public site needs an imprint.');
  },
});

export default defineConfig({
  // './' works in any folder. Set LERNPFAD_BASE=/some/path/ if a host needs an absolute one.
  base: process.env.LERNPFAD_BASE ?? './',
  // One file for all: the budget is 200 KB gzipped, `npm run size` checks it.
  build: {
    assetsInlineLimit: 0,
    target: 'es2022',
    chunkSizeWarningLimit: 700,
    // scripts/build-licenses.ts turns this list into the file we publish, and removes it.
    license: { fileName: '.vite/license.json' },
  },
  // site.config.ts and src/config/flags.ts read these. The browser has no process.env, so the build writes the values in.
  define: Object.fromEntries(
    [
      'LERNPFAD_OWNER',
      'LERNPFAD_EMAIL',
      'LERNPFAD_PACKS',
      'LERNPFAD_SHARE',
      'LERNPFAD_MUSLIM_PACK',
    ].map((name) => [`process.env.${name}`, JSON.stringify(process.env[name] ?? '')]),
  ),
  plugins: [
    react(),
    csp(),
    title(),
    startPage(),
    headers(),
    noindex(),
    legalWarning(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: APP_NAME,
        short_name: APP_NAME,
        lang: 'de',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#F3EFE4',
        theme_color: '#2D6A4F',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: [
          '**/*.{js,css,html,svg,png,json}',
          '**/*-latin-{wght,400}-normal*.woff2',
          '**/*-latin-ext-{wght,400}-normal*.woff2',
        ],
        // The format schemas are for outside tools: no family downloads them, and they open as files.
        // With the year packs switched off, their file is not fetched ahead either.
        globIgnores: ['schemas/**', ...(packsOn() ? [] : ['packs/**'])],
        // Schemas and the license file open as themselves, not as the app.
        navigateFallbackDenylist: [/\/schemas\//, /\/third-party-licenses\.txt$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
