# Public build

`node build-site.mjs` creates `dist/server/index.js` and copies the existing `.openai/hosting.json` to `dist/.openai/hosting.json`. It does not create a hosting project, change its identity, deploy, commit or push. Building requires Node.js 22 or newer and no external dependencies.

The artifact is one self-contained ESM Worker exporting a default `fetch` handler. It embeds the five frontend assets and a deterministic ZIP of explicitly allowlisted source files. The published footer links to `/source.zip`; this link is inserted only into the embedded hosted HTML, so the original local app is unchanged. The ZIP contains the same source snapshot used for the build, including scripts and tests. It excludes `.git`, hosting identity, environment files and logs. Run the build within the Sites packaging workflow so its snapshot matches the committed source input.

The Worker accepts only GET/HEAD for the fixed assets and source archive. It has no API, external fetch, upload, storage, analytics or persistence. Its CSP blocks all browser data connections with `connect-src 'none'`; JavaScript, styles and fonts can only come from the same site. User project data stays in the current browser tab until the user chooses an export. Hosting infrastructure still receives ordinary page and asset requests.

The original `server.mjs`, `npm start`, JSON import/export, Markdown handoff and all-day calendar exports remain available in the downloadable local build. The source ZIP is separate from a user's workspace exports and never contains their current project data.

Run `npm test` and `npm run check` before building. Build tests validate the actual standalone artifact, static route allowlist, security headers, source archive and hosted footer. Automated local checks do not prove that hosting deployment or browser flows on the public URL succeeded; check those separately.

## GitHub Pages mirror

`.github/workflows/pages.yml` runs `npm test` and `npm run check`, then publishes only `index.html`, `styles.css`, `app.mjs`, `planner.mjs` and `sample.mjs` (plus `.nojekyll`) to GitHub Pages. Pages cannot send response headers, so `index.html` carries the same Content Security Policy as a `<meta>` tag (without `frame-ancestors`, which browsers ignore in meta tags). The brand link is relative so the app works under the `/fieldwork/` project path. `python tools/pages/check_pages.py` reproduces that layout locally. The hosting project identifier in `.openai/hosting.json` is kept out of the public repository; `node build-site.mjs` needs it locally only.
