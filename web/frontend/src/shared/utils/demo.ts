/**
 * The read-only demo, built for GitHub Pages with VITE_DEMO=1. It replays recorded runs in the browser instead of
 * calling the engine, so it can show the app but not protect new data. The full app runs locally.
 */
export const IS_DEMO = import.meta.env.VITE_DEMO === '1'

/** Where the demo sends people to run the full app: the repository's instructions. */
export const REPO_URL = import.meta.env.VITE_REPO_URL || 'https://github.com/oluwatobimaxwell/pets-transformer'
export const RUN_LOCALLY_URL = `${REPO_URL}#run-it-locally`

/** The demo's banner sits above every page, so full-screen layouts give up its height. */
export const DEMO_BAR_HEIGHT = '40px'
export const SCREEN_HEIGHT = IS_DEMO ? `calc(100dvh - ${DEMO_BAR_HEIGHT})` : '100dvh'

/** Why the demo can't do something the full app can. */
export const LOCAL_ONLY = 'The online demo replays recorded runs, so it cannot do this. Run PETs Transformer locally to use the full app.'
