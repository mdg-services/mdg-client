import { sentryVitePlugin } from '@sentry/vite-plugin';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { ScreenSkeleton } from './src/components/skeleton/screens';
import { skeletonScreenFor, type SkeletonScreen } from './src/components/skeleton/screenFor';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * The build this bundle came from.
 *
 * Vercel exposes the commit SHA at build time, so a Sentry report can say which
 * deploy it came from — otherwise every issue is stamped with the same "unknown"
 * and you cannot tell a fixed bug from a live one. Falls back to nothing locally.
 */
const RELEASE = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.VITE_RELEASE ?? '';

/**
 * Source-map upload. Build-time only: it adds NOTHING to what a dealer downloads.
 *
 * Without it, every stack trace Sentry shows is minified — `a.b.c is not a
 * function` at `index-Jq4LYgWJ.js:1:48210` — which is close to useless for the
 * thing we added Sentry to answer.
 *
 * `filesToDeleteAfterUpload` matters: the maps are uploaded to Sentry and then
 * REMOVED from the output, so they are never served publicly. A .map file on a
 * public URL hands anyone the app's full source.
 *
 * Skipped entirely when SENTRY_AUTH_TOKEN is absent, so local builds, forks and
 * CI without the secret behave exactly as before.
 */
const sourcemapUpload = process.env.SENTRY_AUTH_TOKEN
  ? [
      sentryVitePlugin({
        org: 'mdg-services',
        project: 'mdg-client',
        authToken: process.env.SENTRY_AUTH_TOKEN,
        release: { name: RELEASE || undefined },
        sourcemaps: { filesToDeleteAfterUpload: ['dist/assets/*.js.map'] },
        telemetry: false,
      }),
    ]
  : [];

/**
 * Preconnect to whatever origin VITE_API_BASE_URL points at, resolved at build
 * time so no host is hardcoded.
 *
 * Nothing opens a connection to the API until the bundle has downloaded, parsed
 * and mounted — the first byte leaves only when the app asks for it. In a
 * WebView on 2G that is a DNS lookup, a TCP handshake and a TLS negotiation,
 * three round trips, all of them serialised after the JavaScript. This hint
 * starts them in parallel with the bundle download instead.
 *
 * `crossorigin` is load-bearing, not decoration: every call this app makes to
 * the API is a CORS fetch, and a connection opened without the attribute lands
 * in a different pool and is never reused — the preconnect would be theatre.
 * Socket.IO dials the same origin, so it inherits the warm socket too.
 *
 * Emits nothing when the variable is unset, malformed or same-origin. A missing
 * preconnect costs only what it would have saved; a wrong one wastes a socket.
 * Doing this in a plugin rather than as a `%VITE_API_BASE_URL%` placeholder in
 * index.html is deliberate — the placeholder form breaks `vite build` outright
 * when the variable is absent.
 */
function apiPreconnect(): Plugin {
  let origin: string | null = null;
  return {
    name: 'api-preconnect',
    configResolved(config) {
      const raw = config.env.VITE_API_BASE_URL as string | undefined;
      try {
        origin = raw ? new URL(raw).origin : null;
      } catch {
        origin = null;
      }
    },
    transformIndexHtml() {
      if (!origin) return [];
      return [
        {
          tag: 'link',
          attrs: { rel: 'dns-prefetch', href: origin },
          injectTo: 'head-prepend' as const,
        },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: origin, crossorigin: '' },
          injectTo: 'head-prepend' as const,
        },
      ];
    },
  };
}

/**
 * The opening loading screen, written into index.html.
 *
 * Before this, the page held a small spinner until the app's code had arrived and run:
 * about a second and a half on a slow phone link the first time, and a blank-looking
 * moment on every open. Now the page carries the loading screens themselves (the same
 * React components the app draws, rendered here at build time), and a few lines of
 * script pick the one for the address and draw it before anything else loads. When the
 * app starts it draws the very same screen (RouteFallback), so the hand-over is seamless.
 *
 * Only on a phone-sized screen or in the phone app, and not inside the browser
 * extension's panel (a frame), which has its own status screen: there the spinner stays.
 * If anything in the script fails, the spinner simply stays too.
 */
function bootSkeleton(): Plugin {
  return {
    name: 'boot-skeleton',
    // In development the stylesheet arrives with the scripts, so there is nothing to gain.
    apply: 'build',
    transformIndexHtml(html) {
      const screens: SkeletonScreen[] = ['today', 'chats', 'reports', 'kavach', 'thread', 'settings', 'page', 'plain', 'login'];
      const markup = Object.fromEntries(
        screens.map((screen) => [screen, renderToStaticMarkup(createElement(ScreenSkeleton, { screen, frame: true, label: 'Loading' }))]),
      );
      const script =
        '(function(){try{' +
        "var root=document.getElementById('root');" +
        'if(!root||window.top!==window)return;' +
        "if(!(window.ReactNativeWebView||(window.matchMedia&&matchMedia('(max-width: 767px)').matches)))return;" +
        "var saved=JSON.parse(localStorage.getItem('mdg.client.auth')||'null');" +
        'var state=(saved&&saved.state)||{},user=state.user;' +
        `var screenFor=${skeletonScreenFor.toString()};` +
        `var screens=${JSON.stringify(markup)};` +
        "var html=screens[screenFor(location.pathname,!!state.token,!!user&&user.role!=='admin'&&user.dealerStatus==='PLANNING')];" +
        'if(html)root.innerHTML=html;' +
        '}catch(e){}})();';
      return html.replace('<!--boot-skeleton-->', `<script>${script.replace(/<\//g, '<\\/')}</script>`);
    },
  };
}

export default defineConfig({
  // The Sentry plugin must come last so it sees the final, emitted bundle.
  plugins: [react(), apiPreconnect(), bootSkeleton(), ...sourcemapUpload],
  define: {
    // Sentry's documented tree-shaking flags. Without them the SDK ships its
    // debug logging and its whole performance-tracing tree, neither of which this
    // app uses — and every kilobyte here is paid for by a dealer on 2G.
    __SENTRY_DEBUG__: false,
    __SENTRY_TRACING__: false,
    __RRWEB_EXCLUDE_SHADOW_DOM__: true,
    __RRWEB_EXCLUDE_IFRAME__: true,
    // Vercel's VERCEL_GIT_COMMIT_SHA is not VITE_-prefixed, so Vite will not expose
    // it on its own. Inline it, so the running app stamps every report with the same
    // release the source maps were uploaded under — otherwise they never match.
    'import.meta.env.VITE_RELEASE': JSON.stringify(RELEASE),
    // Changes with every build. The saved copy of the dealer's screens (lib/queryPersist) is
    // thrown away when it changes, so a new release never reads data shaped for the old one.
    'import.meta.env.VITE_BUILD_STAMP': JSON.stringify(RELEASE || String(Date.now())),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@dk/shared/schemas': path.resolve(__dirname, './shared/src/schemas/index.ts'),
      '@dk/shared/types': path.resolve(__dirname, './shared/src/types/index.ts'),
      '@dk/shared': path.resolve(__dirname, './shared/src/index.ts'),
    },
  },
  build: {
    // Emitted only so the Sentry plugin can upload them; it then deletes them, so
    // no .map is ever served. With no auth token they are not generated at all.
    sourcemap: Boolean(process.env.SENTRY_AUTH_TOKEN),
    // Match the older Chromium in Android 8–9 System WebView so cheap phones
    // parse the bundle without deopting. esbuild only lowers output syntax here;
    // Vite never injects runtime API polyfills, so nothing needed is dropped.
    target: 'es2019',
    reportCompressedSize: false,
    // Pictures are never folded into the code as text: inlined, a picture would be downloaded
    // again inside every new build of the code, and would lose its own year-long cache.
    assetsInlineLimit: (file: string) => (file.includes('/assets/art/') ? false : undefined),
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Stable, long-cached vendor chunks: a code-only deploy re-downloads just
        // the changed app/route chunk, not the whole framework. socket.io lands in
        // its own chunk that only the (lazy) authenticated shell pulls in, so the
        // login screen never fetches it. React + ReactDOM + Router MUST share one
        // chunk to avoid a split-React "dispatcher is null" runtime error.
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'data-vendor': ['@tanstack/react-query', 'zustand'],
          'form-vendor': ['react-hook-form', '@hookform/resolvers', 'zod'],
          'realtime-vendor': ['socket.io-client'],
          // Every line icon in one cached file. Split by use, they came as about 60 files of
          // 0.5 KB each, a request apiece, on the way to every first screen.
          'icons-vendor': ['lucide-react'],
        },
        // Fold pieces under 2 KB into the chunks that load with them: a screen came as dozens of
        // sub-1 KB files, each a request of its own. Kept small on purpose: at 10 KB, Rollup moved
        // 14 KB (compressed) into the first download, which Sign-in would pay for too; at 2 KB the
        // first download grows by 1 KB.
        experimentalMinChunkSize: 2_000,
      },
    },
  },
  server: { port: 5174, host: true },
});
