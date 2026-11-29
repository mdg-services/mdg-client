import { act, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as React from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { NavigationProgress } from '@/components/RouteFallback';

afterEach(() => window.history.replaceState(null, '', '/'));

/** A screen whose code arrives only when the test says so. */
function slowScreen() {
  let arrive!: () => void;
  const Screen = React.lazy(
    () =>
      new Promise<{ default: React.ComponentType }>((resolve) => {
        arrive = () => resolve({ default: () => <div>next screen</div> });
      }),
  );
  return { Screen, arrive: () => arrive() };
}

describe('NavigationProgress', () => {
  it('keeps the screen on show and runs the bar until the next one is drawn', async () => {
    const { Screen, arrive } = slowScreen();
    render(
      <BrowserRouter future={{ v7_startTransition: true }}>
        <NavigationProgress />
        <React.Suspense fallback={<div>blank page</div>}>
          <Routes>
            <Route path="/" element={<Link to="/next">open</Link>} />
            <Route path="/next" element={<Screen />} />
          </Routes>
        </React.Suspense>
      </BrowserRouter>,
    );

    fireEvent.click(screen.getByText('open'));
    // The old screen stays; no empty page with a spinner.
    expect(screen.getByText('open')).toBeInTheDocument();
    expect(screen.queryByText('blank page')).not.toBeInTheDocument();
    expect(await screen.findByRole('progressbar')).toBeInTheDocument();

    await act(async () => arrive());
    expect(await screen.findByText('next screen')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('shows nothing when a screen opens at once', async () => {
    render(
      <BrowserRouter future={{ v7_startTransition: true }}>
        <NavigationProgress />
        <Routes>
          <Route path="/" element={<Link to="/next">open</Link>} />
          <Route path="/next" element={<div>next screen</div>} />
        </Routes>
      </BrowserRouter>,
    );
    fireEvent.click(screen.getByText('open'));
    expect(await screen.findByText('next screen')).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 250));
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});

/**
 * The sweep is plain CSS, which jsdom does not run: these read the rules that draw it. (The file is
 * read from disk: this suite runs with `css: false`, which empties a stylesheet import, `?raw` too.)
 */
describe('the progress bar sweep', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../index.css'), 'utf8');
  const block = (selector: string) => {
    const at = css.indexOf(selector);
    expect(at, `${selector} is in index.css`).toBeGreaterThanOrEqual(0);
    return css.slice(at, css.indexOf('\n}', at) + 2);
  };

  it('left to right: starts at the left end and runs to the right, as it always did', () => {
    const bar = block('.nav-progress::before {');
    expect(bar).toContain('left: 0;');
    expect(bar).toContain('animation: nav-progress 1.1s ease-in-out infinite;');
    const keys = block('@keyframes nav-progress {');
    expect(keys).toMatch(/from\s*{\s*transform: translateX\(-100%\);/);
    expect(keys).toMatch(/to\s*{\s*transform: translateX\(250%\);/);
  });

  it('right to left: starts at the right end and runs to the left, the same sums turned over', () => {
    const bar = block("html[dir='rtl'] .nav-progress::before {");
    expect(bar).toContain('left: auto;');
    expect(bar).toContain('right: 0;');
    expect(bar).toContain('animation-name: nav-progress-rtl;');
    const keys = block('@keyframes nav-progress-rtl {');
    expect(keys).toMatch(/from\s*{\s*transform: translateX\(100%\);/);
    expect(keys).toMatch(/to\s*{\s*transform: translateX\(-250%\);/);
  });
});
