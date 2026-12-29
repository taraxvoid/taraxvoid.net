# CLAUDE.md

Guidance for Claude Code in this repo. See README.md for setup and deployment.

## Stack

Astro 7 + Emdash (CMS, SSR) on Cloudflare Workers, D1, R2, KV. **aube**, not Bun or pnpm (this overrides the global Bun default). aube keeps pnpm's files: `pnpm-lock.yaml` and `pnpm-workspace.yaml` (build allowlist, release cooldown, overrides) are still the source of truth, so don't add an `aube-lock.yaml`. aube is pinned by `packageManager` (bootstrapped by `mise.toml`, keep the two in step) and Node by `devEngines.runtime` in package.json; aube resolves that Node and runs scripts with it, so run tools through `aube run` / `aube exec` rather than a global install. Locally, `node_modules` links into aube's global virtual store (`~/.cache/aube`), so worktrees share package trees instead of each holding a full copy.

## Commands

```fish
aube run dev                # dev server; admin at /_emdash/admin
aube run lint               # biome check (format + lint); `aube run format` fixes
aube run check              # astro check
aube run test:unit          # vitest: test/unit and test/pages
aube run test:e2e           # builds with PUBLIC_GA_MEASUREMENT_ID=G-E2ETEST123, then playwright
aube run test:e2e:editor    # signed-in editor: wizard + virtual passkey, verifies cookies/storage vs the privacy page
aube run test:e2e:gtm       # same consent specs against a Tag-Manager-only build
aube run check:placeholders # deploy gate: template placeholders must be replaced
aube run check:licenses     # fails on GPL/AGPL etc.; one reviewed exception, see the script
aube run test:push          # lint + check + unit + e2e (pre-push hook)
```

In the Claude sandbox, e2e builds and runs need loopback in the Bash call's `allowed_domains` (`localhost`, `127.0.0.1`, `[::1]`).

Hooks (lefthook, shared from voidflow's `lefthook/base.yml`; install the binary with `mise install`): pre-commit formats and re-stages, then runs arbitre, `check`, `test:unit`, and (when `package.json`, the lockfile or `scripts/check-licenses.ts` changes) licenses and `aube audit`. Pre-push runs `test:push`. Never bypass with `--no-verify`; fix the cause.

Renovate can't run aube, so `relock-aube.yml` relocks its PRs with aube and pushes the lockfile. Lock file maintenance is off in `renovate.json`: run `aube update` by hand.

## This site

taraxvoid.com (canonical) on the voidsite template; taraxvoid.net and taraxvoid.dev 301 to it (`redirectHosts` in `site.config.ts`, `src/lib/host-redirect.ts`, run first in `src/middleware.ts`). Tracking issue: #32. Keep template files close to upstream; site-specific code is `src/data/`, `src/lib/{host-redirect,resume-parse,status}.ts`, `src/pages/{resume,resume.json,status}.astro`/`.ts`, `src/pages/resume/`, `src/components/StatusReport.astro` and the blog (`src/lib/{blog,blog-data,blog-feeds,portable-text-html}.ts`, `src/components/blog/`, `src/pages/blog/`).

- **Resume** is vendored from taraxvoid/resumes (Omaha: `src/data/resume.json`, `public/resume.{md,pdf}`; Bay Area: `src/data/resume-bay.json`, `public/resume/bay.{md,pdf}`, served at `/resume/bay` and deliberately unlinked). Never edit by hand; `vendor-resume.yml` opens the PR.
- **Status** comes from voidlight's `/status.json` (`siteConfig.statusUrl`), fetched server-side; must degrade, never throw.
- **Blog** is Emdash's `posts` collection (fields in `seed/seed.json`: kind, summary, optional runnable command). Each entry is also served as markdown (`/blog/<slug>.md`) and in `/blog/rss.xml`; `llms.txt` lists them. With nothing published there is no Blog link, `/blog` is a 404 and the feed is off, so browser specs use the fixture at `/e2e/blog`.
- **Write-ups and talks** start in `writing/<slug>/`: `post.md` (imported into Emdash, which is then the source of truth) and `slides.md` (Marp, rendered with `aube run slides`). `writing/README.md` has the steps. Diagrams both use live in `public/diagrams`.
- **Logo** is drawn by `src/lib/logo.ts`. Never edit the SVGs in `brand/`, `src/brand/` or `public/favicon.svg` by hand: run `node scripts/brand.ts` (its header says how the PNG and ICO files are rendered). Condensing closes TARAXVOID up into TXV in `dossier.css`.
- **Redaction fonts** (`public/fonts/redaction`) are licensed to the taraxvoid domain only: never copy them into voidsite or any other repo.

## Layout

- `src/site.config.ts`: the one per-site config (entity, emails, legal flags, AI-crawler policy). Legal pages and footer read it.
- `src/lib/`: pure, unit-tested logic (`theme`, `consent`, `google-tag`, `robots`, `structured-data`, `contact`, `turnstile`, `wordmark`) plus `analytics.ts` (what this build enables, from `PUBLIC_*` env) and the browser loader `google-loader.ts`.
- Contexts (W10, multi-domain): `siteConfig.contexts` lists the hosts one deploy serves. `src/lib/context.ts` resolves a request's context (pure, unit-tested) and `src/middleware.ts` puts it on `Astro.locals.context`; read it from there, never from the hostname. Empty `contexts` means one context from the top-level fields. On non-production hosts `?context=<id>` selects one (session cookie `voidsite-context-preview`, never set on a production host); `/_emdash/*` on a non-canonical production host redirects to the canonical one. With two or more contexts the header lockup gets a `<details>` switcher (`switcherLinks` in `src/lib/header.ts`); each context can set its own `label`, `tagline`, `accent` and `header.mark`/`header.wordmark`. e2e builds (`PUBLIC_E2E_FIXTURES=1`) serve the fixture contexts in `src/lib/e2e-contexts.ts`, so browser specs see several contexts on localhost.
- `src/layouts/Base.astro` is the starter's layout with Emdash wiring; keep edits small so upstream diffs stay easy. `Legal.astro` wraps legal pages.
- `src/components/SiteHeader.astro`: the header. With `header.condense` in `site.config.ts` it sticks and shrinks on scroll down, expands on scroll up (logic in `src/lib/header.ts`); with a `header.mark` the wordmark slides left behind it, a context `label` docks against the mark ("TXV" + ".net"), and the mark scrolls back to top. Links and buttons never appear, disappear or change rows (here, below 64rem: lockup, then links, GitHub button and theme toggle); `header.spec.ts` fails when they don't fit one row from 360px up, Blog link included, so change the design rather than the test. `header.wordmark` names an SVG under `src/brand/` that is inlined (via `src/lib/wordmark.ts`) so unfilled paths follow the theme (`--brand-wordmark` overrides the color); it wins over the Emdash site logo. The outer `<header>` keeps its full height so condensing never shifts the page. Extra header buttons go in Base's `header-actions` slot.
- `src/pages/`: the starter's routes plus `privacy`, `terms`, `accessibility`, optional `sub-processors`, `do-not-sell` and `contact` + `api/contact` (404 unless enabled in `site.config.ts`), `robots.txt.ts` (overrides Emdash's), `llms.txt.ts`, and `sitemap.xml.ts` / `sitemap-[collection].xml.ts`, which hand the canonical context to Emdash's own sitemap routes and give other contexts theirs (`src/lib/discovery.ts`). Don't add `@astrojs/sitemap`. A non-indexable context answers `X-Robots-Tag: noindex` on everything and has no sitemap or `llms.txt`; its robots.txt still allows fetching so the noindex is seen.
- `wrangler.jsonc`: production, plus a `previews` block with separate D1/R2 so PR previews never touch production data. The build writes `.wrangler/deploy/config.json` pointing at `dist/server/wrangler.json`, so plain `wrangler deploy` and `wrangler preview` work.

## Rules that matter

- **Emdash needs `EMDASH_SITE_URL`** (`vars` in wrangler.jsonc, placeholder `example.com`): production setup refuses without it and passkeys use it as their relying-party id.
- **Privacy copy must match behavior.** Analytics wording is driven by `src/lib/analytics.ts` (per context through `contextAnalytics`: a tool runs where the build has it and the context's `analytics` allows it; the privacy page lists each context); if you add a cookie, storage key, third-party request or vendor, update `privacy.astro` and `site.config.ts` in the same change, and extend `test/e2e/legal.spec.ts`.
- **Consent.** Google tags load only after an explicit accept; GPC counts as a decline; only analytics is ever granted (ads signals stay denied). Don't add scripts that bypass `src/lib/consent.ts`.
- **CSP** (`src/lib/csp.ts`). Public pages get Astro's hash-based policy as a header; `/_emdash` keeps Emdash's own; signed-in editors get `editorCsp` (inline allowed, for the toolbar). Astro does not hash `is:inline` scripts: add the hash to `cspConfig`, or insert it from Base's frontmatter before any await (a child component is too late). A new third party needs a source here, or the browser blocks it. Cloudflare's analytics beacon is deliberately not allowed. `test/e2e/csp.spec.ts` checks every page.
- **Theme.** One header button flips light and dark; landing on what the browser prefers clears the stored choice (`togglePreference`). No `data-theme` means follow the browser (also the no-JS behavior). The inline script in `HeadMeta.astro` is `themeInitScript` from `src/lib/theme.ts`, which mirrors the functions beside it; keep them in sync, and `--bg` in `global.css` must match `THEME_COLORS`.
- **Accessibility.** The accessibility page claims no conformance level and lists only what tests back up. Don't add claims the suite can't check. Axe runs on every public page in both schemes; add new pages to `paths` in `test/e2e/fixtures.ts`, which the site, a11y and agent-legibility specs share. Browser specs import `test` from there too: it serves a stub for Turnstile's script, so no test depends on Cloudflare.
- **Agent legibility.** `agent-legibility.spec.ts` mirrors rvnflt's audit: never name an AI search or user crawler (`AI_ANSWER_BOTS`) in robots.txt, keep pages readable without JS, no `noindex`/`nosnippet`. `llms.txt` and Content-Signal stay but are not selling points; no provider is known to read them.
- **Style.** Biome: 4 spaces, single quotes, no semicolons, 80 columns. Pure logic gets a unit test first.
- **Secrets.** `.env` and `.dev.vars` are gitignored; never commit `EMDASH_ENCRYPTION_KEY`.
- Conventional commits.
