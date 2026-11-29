# Deployment

**Nothing is deployed. There is no shareable URL.** By founder decision (`docs/FOUNDER_DECISIONS_REV4.md`) this release is local only. No hosting account was used, no service was bought, and no other project's host was reused.

## What exists

The app is a static site: `npm run build` writes `dist/` (one `index.html`, hashed files under `/assets/`, self-hosted fonts). It needs no server code, no environment variables and no secrets.

Because it uses address-based routes (`/story/...`, `/clues`), a host must answer any unknown path with `index.html`. Two generic fallback files are prepared for that and have **not been exercised on a real host**:

- `public/_redirects` (copied into `dist/`): `/*  /index.html  200`, the form Netlify and Cloudflare Pages read.
- `vercel.json`: a rewrite of every path to `/index.html`.

Locally, `npm run preview` serves `dist/` at http://localhost:4173 with the same fallback, and the browser tests check direct-route refresh and asset paths against it (`VERIFY.md`, Q05).

## To host it later (a person does this, with the founder's go-ahead)

1. The public GitHub repository exists (`jr-betterportion/career-clarity`, default branch `main`). CI is in `.github/workflows/ci.yml` and passed on `main` on 2026-11-29.
2. Pick a static host and connect the repository. Build command `npm run build`, output directory `dist`, Node 22.
3. Serve it from the root of a domain or subdomain. Asset paths are absolute (`/assets/...`), so a sub-folder such as `example.org/career/` needs Vite's `base` option set first.
4. Open the preview address and check: the first story loads, a deep link such as `/story/registered_nurse_a` loads after a refresh, an unknown address shows "That page is not here", and Settings can download a backup.
5. Before sharing the address with anyone: founder approval of the screenshots, and the human content review in `CONTENT_REVIEW.md`.

## Things to know before hosting

- Each person's answers live only in their own browser on the hosted origin. Changing the domain later leaves their saved answers behind on the old one; a backup file is the only way to carry them.
- Research mode (`/?research=1`) is for in-person testing on one Mac. A hosted copy would offer it to anyone who typed the address, so decide whether to remove it before hosting (`docs/FOUNDER_DECISIONS_REV4.md`).
- The app makes no network requests besides loading its own files. Any analytics, error reporting or sign-in added by a host or later change would break the privacy statements shown in Settings and About.
- The scripts total about 0.9 MB before compression, 231 kB gzipped (`App` 682 kB / 162 kB gzipped, `index` 222 kB / 70 kB gzipped); the build prints a size warning for the larger one. Load time on a slow phone connection was not measured.
