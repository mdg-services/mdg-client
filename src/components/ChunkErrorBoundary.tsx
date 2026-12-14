import * as React from 'react';

import reloadPhone from '@/assets/art/icons/reload-phone.webp?inline';
import './chunkError.css';

/**
 * This screen has to read in every language at once: it is drawn when the app
 * itself failed to load, so the language store and the catalog may be exactly what
 * is missing. Hindi and English as before, now Odia too, each its own piece.
 */
const ODIA_DIDNT_LOAD = 'କିଛି ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ।';
const TRY_AGAIN = ['दोबारा कोशिश करें', 'ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ', 'Try again'].join(' · ');

interface Props {
  children: React.ReactNode;
  /** Override the reload action — mainly so tests don't hit window.location. */
  onReload?: () => void;
  /** When this changes (the app passes the address), a caught error is let go
   * and the children are drawn again. */
  resetKey?: string;
}

/**
 * Catches a failed route-chunk load (network dropped mid-fetch on 2G, or any
 * render error) and offers a reload instead of white-screening the app for a
 * non-technical user. A full reload re-fetches a fresh module graph, which
 * recovers a chunk that failed to download.
 */
export class ChunkErrorBoundary extends React.Component<
  Props,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  componentDidCatch(error: unknown) {
    // Keep the underlying error visible. A chunk miss is fixed by the reload
    // below; a genuine render bug (which also lands here) would otherwise be
    // invisible — this is the hook to wire remote logging into later.
    console.error('App chunk-load / render error:', error);
  }

  private handleReload = () => {
    if (this.props.onReload) this.props.onReload();
    else window.location.reload();
  };

  render() {
    if (this.state.failed) {
      return (
        <div className="mobile-load-error flex min-h-full flex-col items-center justify-center gap-3 px-6 text-center">
          {/* Built into the code, not fetched: this shows exactly when a file did not load. */}
          <img src={reloadPhone} alt="" width={176} height={164} className="mobile-load-error__art" />
          <p className="text-body text-text-muted">
            कुछ लोड नहीं हो पाया।
            <br />
            <span className="text-text-subtle">Something didn’t load.</span>
            <br />
            <span lang="or" className="text-text-subtle leading-relaxed">
              {ODIA_DIDNT_LOAD}
            </span>
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mobile-load-error__retry rounded-full bg-brand px-5 py-2 text-cta text-text-inverse"
          >
            {TRY_AGAIN}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
