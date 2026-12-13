/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  /** Sentry DSN. Empty/absent ⇒ error reporting is not loaded at all. */
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_ENV?: string;
  /** Commit SHA or version, so a report names the bundle it came from. */
  readonly VITE_RELEASE?: string;
  /** Set at build time; changes every build (see lib/queryPersist). */
  readonly VITE_BUILD_STAMP?: string;
  /**
   * Comma list of the extension origins whose sign-in message the embedded app
   * believes (ADR 0032 §6). Empty ⇒ the published Dealer Kavach extension alone.
   */
  readonly VITE_EXTENSION_ORIGINS?: string;
  /** "false" hides New Pump Guide's sign-up (ADR 0058 §11). Absent ⇒ offered. */
  readonly VITE_PLANNER_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
