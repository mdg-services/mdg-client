import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { App, warmStartScreen } from './App';
import { seedOnline, watchReach } from './features/network/network';
import { ToastProvider } from './components/ui';
import { loadEmbedBridge } from './features/embed/loadEmbedBridge';
import { isEmbedded } from './lib/embedMode';
import { bootLang, installLangLoader, refreshEnabledLangs } from './lib/langSetup';
import { initMonitoring } from './lib/monitoring';
import { installPerfReport } from './lib/perfReport';
import { hasSavedScreens, persistOptions, queryClient } from './lib/queryPersist';
import { prefetchStartScreen } from './lib/startScreen';
import { artFormatReady } from './lib/art';
import { isPlannerUser } from './features/planner/isPlanner';
import { useAuthStore } from './store/auth';
import { clearRetiredStorage } from './lib/retiredStorage';
import { installTouchGuards } from './lib/touchGuards';

import './fonts.css';
import './index.css';
import './styles/statusBar.css';
import './components/skeleton/skeleton.css';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Missing #root element');

// Install the WebView touch-affordance guards before first paint so the
// drag/contextmenu/pinch listeners exist before any image renders.
installTouchGuards();

// Arm error reporting before anything can crash. This costs a few hundred bytes and
// downloads nothing: the Sentry SDK is only fetched if something actually breaks
// (see lib/monitoring). With no VITE_SENTRY_DSN it is a no-op and shakes out.
initMonitoring();

// Drop what an older version stored for a feature this one no longer has.
clearRetiredStorage();

// Time what dealers wait for on their own phones and send it to our server
// (lib/perfReport). Timings only — never a message or anything typed.
installPerfReport();

// Inside the Dealer Kavach extension's side panel (`?embed=extension`, ADR 0032 §6) the
// panel hands this app its sign-in. Its own chunk, so the web app and the phone shell
// never download it (and a chunk that fails to load shows the load-failed screen).
if (isEmbedded()) {
  void loadEmbedBridge();
}

// A language beyond Hindi/Hinglish/English is a lazy chunk of words: have it ready before the first
// paint (a short wait at most), keep it loaded when the language changes, and learn which languages the
// server has switched on for the picker. None of this blocks a Hindi or English reader.
installLangLoader();
void refreshEnabledLangs();

// With a saved sign-in, the opening screen's code and data start downloading now, side by
// side, instead of one after the other once the app has drawn itself (lib/startScreen).
{
  const { token, user } = useAuthStore.getState();
  if (token && !isEmbedded()) {
    warmStartScreen(window.location.pathname, isPlannerUser(user));
    // With a saved copy of the screens (lib/queryPersist) the screen opens on that and refreshes
    // only what is out of date; asking early again would only spend data.
    if (!hasSavedScreens()) prefetchStartScreen(queryClient, window.location.pathname);
  }
}

// Know from the first moment whether the phone can reach us (features/network).
seedOnline();
watchReach(queryClient);

async function start(rootElement: HTMLElement): Promise<void> {
  // The words, and whether this phone draws the lighter AVIF pictures (lib/art), side by side.
  await Promise.all([bootLang(), artFormatReady()]);
  ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    {/* Opens on the screens saved last time and refreshes behind them (lib/queryPersist). */}
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      {/* Every screen change runs as a React transition: the screen on show
          stays up until the next one's code has arrived, instead of the page
          going blank behind a small spinner on each first visit. */}
      <BrowserRouter future={{ v7_startTransition: true }}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </PersistQueryClientProvider>
  </React.StrictMode>,
  );
}

void start(rootEl);

// Whether the page is scrolled, for the strip behind the iPhone clock (styles/statusBar.css): it
// fills in once content could slide under the clock, and stays out of the way at the top.
{
  let scrolled = false;
  const mark = () => {
    const now = window.scrollY > 0;
    if (now === scrolled) return;
    scrolled = now;
    document.documentElement.toggleAttribute('data-scrolled', now);
  };
  window.addEventListener('scroll', mark, { passive: true });
}

// A copy of the app itself on the phone (public/sw.js), so it opens with no internet and shows the
// screens saved last time. Not inside the extension's side panel, where nothing is kept, and not in
// development, where files change under the same names.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !isEmbedded()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
