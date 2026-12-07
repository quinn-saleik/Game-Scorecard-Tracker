import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative base so the built assets resolve correctly no matter what path
  // GitHub Pages serves the app from (e.g. https://user.github.io/repo-name/).
  base: './',
  // Short commit id stamped into the build (set by GitHub Actions as GITHUB_SHA)
  // so each error report says which version of the app it came from.
  define: {
    __BUILD_ID__: JSON.stringify((process.env.GITHUB_SHA || 'dev').slice(0, 7)),
  },
  // Pure-logic tests (scoring math, stats aggregation) — no DOM needed, so
  // the default 'node' environment is enough and keeps runs fast.
  test: {
    environment: 'node',
    globals: true,
  },
})
