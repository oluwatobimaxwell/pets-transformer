/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the backend answers; empty means the page's own address. */
  readonly VITE_API_URL?: string
  /** '1' builds the read-only demo for GitHub Pages, which replays recorded runs instead of calling the engine. */
  readonly VITE_DEMO?: string
  /** The repository the demo links to for running the full app. */
  readonly VITE_REPO_URL?: string
}
