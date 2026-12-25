import './localEnv.ts';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer, defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { siteConfig } from './site.config.ts';
import { APP_NAME } from './src/i18n/appName.ts';
import { INSTALL } from './src/i18n/de/install.ts';
import type * as OnboardingModule from './src/screens/Onboarding/Onboarding.tsx';
import { muslimPackOn, packsOn } from './src/config/flags.ts';

/** Files of packs that are switched off: not fetched ahead, and not in the build at all. */
const PACKS_OFF = [
  ...(packsOn() ? [] : ['packs/official.json', 'packs/routines.json', 'screenshots/themen.jpg']),
  ...(muslimPackOn() ? [] : ['packs/muslim.json']),
];
const BOOT = readFileSync(new URL('src/boot.js', import.meta.url), 'utf8');
/** The one inline script the policy allows, by its exact text. */
const BOOT_HASH = createHash('sha256').update(BOOT).digest('base64');
const CSP = `default-src 'self'; script-src 'self' 'sha256-${BOOT_HASH}'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'none'`;

/** JPEG is not in the service worker's file pattern, so no family downloads them ahead. */
const SCREENSHOTS = Object.entries(INSTALL.screenshots)
  .map(([name, label]) => ({
    src: `screenshots/${name}.jpg`,
    sizes: '860x1864',
    type: 'image/jpeg',
    form_factor: 'narrow' as const,
    label,
  }))
  .filter(({ src }) => !PACKS_OFF.includes(src));

/**
 * Installed apps take a new icon only when its address changes, so the address follows the file.
 */
const icon = (file: string) => {
  const bytes = readFileSync(new URL(`public/${file}`, import.meta.url));
  return `${file}?v=${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}`;
};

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
/** In the page itself, because each file before the first paint costs a slow phone half a second. */
const boot = (): Plugin => ({
  name: 'lernpfad-boot',
  transformIndexHtml: () => [{ tag: 'script', children: BOOT, injectTo: 'head' }],
});
/** Moves the styles into the page, for the same reason. */
const inlineStyles = (): Plugin => ({
  name: 'lernpfad-inline-styles',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle = {} }) =>
      html.replace(/<link rel="stylesheet"[^>]*\/(assets\/[^"]+)">/g, (_, file: string) => {
        const sheet = bundle[file];
        if (sheet?.type !== 'asset') throw new Error(`${file} is not in the build.`);
        delete bundle[file];
        // Addresses in a style sheet start at its folder, in the page at the page's.
        const css = String(sheet.source).replaceAll('url(./', 'url(./assets/');
        return `<style>${css}</style>`;
      }),
  },
});
/**
 * Writes the page a new family sees into index.html, so it shows before the app has loaded.
 * src/boot.js decides who sees it, and the app removes it. Its buttons are off until then.
 */
const startPage = (): Plugin => ({
  name: 'lernpfad-start-page',
  apply: 'build',
  async transformIndexHtml() {
    const vite = await createServer({
      configFile: false,
      envDir: false,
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
 * Response headers for Hostinger, whose LiteSpeed server reads .htaccess. A folder's file adds to
 * the one above it. Outside assets/, the browser asks for a new version on each visit.
 */
const HTACCESS = {
  '.htaccess': `<IfModule mod_headers.c>
  Header always set Content-Security-Policy "${CSP}; frame-ancestors 'none'"
  Header always set Referrer-Policy "no-referrer"
  Header always set Strict-Transport-Security "max-age=31536000"
  Header always set X-Content-Type-Options "nosniff"
  Header set Cache-Control "no-cache"
</IfModule>
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/plain text/javascript application/javascript application/json application/manifest+json image/svg+xml
</IfModule>
<IfModule mod_rewrite.c>
  RewriteEngine On
  # LiteSpeed ends TLS before it and reports HTTPS as off, so the forwarded scheme decides.
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
  # www is another address with its own data, so it leads to the one address.
  RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
  RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]
</IfModule>
`,
  'assets/.htaccess': `<IfModule mod_headers.c>
  Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`,
  'schemas/.htaccess': `<IfModule mod_headers.c>
  Header set Access-Control-Allow-Origin "*"
</IfModule>
`,
};
const headers = (): Plugin => ({
  name: 'lernpfad-headers',
  apply: 'build',
  generateBundle() {
    for (const [fileName, source] of Object.entries(HTACCESS))
      this.emitFile({ type: 'asset', fileName, source });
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
/** Vite copies all of public/ into the build. */
const dropPacksOff = (): Plugin => {
  let out = '';
  return {
    name: 'lernpfad-packs-off',
    apply: 'build',
    configResolved: ({ root, build }) => {
      out = resolve(root, build.outDir);
    },
    closeBundle: () => PACKS_OFF.forEach((file) => rmSync(resolve(out, file), { force: true })),
  };
};
const legalWarning = (): Plugin => ({
  name: 'lernpfad-legal',
  apply: 'build',
  buildEnd() {
    for (const [name, value] of Object.entries(siteConfig))
      if (!value.trim())
        this.warn(`site.config.ts: "${name}" is empty. Set its build variable before publishing.`);
  },
});

export default defineConfig({
  // localEnv.ts reads .env. Vite's own reading would also apply VITE_ names and NODE_ENV.
  envDir: false,
  // './' works in any folder. Set LERNPFAD_BASE=/some/path/ if a host needs an absolute one.
  base: process.env.LERNPFAD_BASE ?? './',
  // One file for all, as long as it fits the 200 KB for the first screen. `npm run size` checks it.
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
    boot(),
    inlineStyles(),
    startPage(),
    headers(),
    noindex(),
    legalWarning(),
    dropPacksOff(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: APP_NAME,
        short_name: APP_NAME,
        description: INSTALL.description,
        lang: 'de',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#F3EFE4',
        theme_color: '#2D6A4F',
        icons: [
          { src: icon('icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: icon('icon-512.png'), sizes: '512x512', type: 'image/png' },
          {
            src: icon('icon-maskable-512.png'),
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: icon('icon-monochrome-512.png'),
            sizes: '512x512',
            type: 'image/png',
            purpose: 'monochrome',
          },
        ],
        screenshots: SCREENSHOTS,
      },
      // The icons are precached by the pattern below, under their plain names.
      includeManifestIcons: false,
      workbox: {
        globPatterns: [
          '**/*.{js,css,html,svg,png,json}',
          '**/*-latin-{wght,400}-normal*.woff2',
          '**/*-latin-ext-{wght,400}-normal*.woff2',
        ],
        // The format schemas are for outside tools: no family downloads them, and they open as files.
        // The files of packs that are switched off are not fetched ahead either.
        globIgnores: ['schemas/**', ...PACKS_OFF],
        // Schemas and the license file open as themselves, not as the app.
        navigateFallbackDenylist: [/\/schemas\//, /\/third-party-licenses\.txt$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
