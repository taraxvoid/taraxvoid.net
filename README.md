# taraxvoid.net

<a href="https://github.com/taraxvoid/voidflow">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/CI-voidflow-8b8fd9?labelColor=2b2d3a&style=flat">
    <img alt="CI: voidflow" src="https://img.shields.io/badge/CI-voidflow-5a5fb8?labelColor=3a3d4d&style=flat">
  </picture>
</a>

Portfolio, resume and blog for Tara \X/ V01D, live at <https://taraxvoid.net>. taraxvoid.com and taraxvoid.dev redirect there.

Built on voidsite: [Astro](https://astro.build) with the Emdash CMS, server-rendered on Cloudflare Workers with D1, R2 and KV.

## Development

Install the pinned tools with [mise](https://mise.jdx.dev), then:

```sh
mise install
aube install
aube run dev
```

The dev server runs at <http://localhost:4321>, with the CMS admin at `/_emdash/admin`.

### Contact form

The form works locally with Cloudflare's Turnstile test keys. Put the test secret in `.dev.vars` (gitignored):

```sh
TURNSTILE_SECRET=1x0000000000000000000000000000000AA
TURNSTILE_HOSTNAMES=example.com
```

`example.com` is the hostname Cloudflare returns for test keys.

## Checks

| Command | What it does |
| --- | --- |
| `aube run lint` | Biome lint and format check (`aube run format` fixes) |
| `aube run check` | Type checks |
| `aube run test:unit` | Vitest unit and page tests |
| `aube run test:e2e` | Builds, then runs Playwright, axe checks included |
| `aube run test:e2e:gtm` | Consent specs against a Tag Manager build |
| `aube run test:e2e:editor` | Signed-in editor flow. Wipes the local database |
| `aube run test:push` | Lint, type check, unit and e2e (the pre-push hook) |

Install the browsers once:

```sh
aube exec playwright install chromium webkit
```

## Editing content

- **Blog:** in the CMS admin. Nothing links to `/blog` until an entry is published.
- **Write-ups and talks:** drafted in `writing/`, see [its README](writing/README.md).
- **Projects:** `src/data/projects.ts`
- **Home page intro:** `src/pages/index.astro` and `src/components/dossier/Pitch.astro`
- **Site details, legal pages and navigation:** `src/site.config.ts`
- **Resume:** don't edit it here. `src/data/resume.json`, `public/resume.md` and `public/resume.pdf` (Omaha), plus `src/data/resume-bay.json` and `public/resume/bay.{md,pdf}` (Bay Area), are copied from the `taraxvoid/resumes` repo by the [vendor-resume workflow](.github/workflows/vendor-resume.yml), which opens a PR when they change.

The resume is published at `/resume`, `/resume.json`, `/resume.md` and `/resume.pdf`. The Bay Area version is at `/resume/bay`, with the same three extensions; nothing on the site links to it.

## Deployment

Every push to `main` deploys to production once CI passes. Each non-draft PR gets a preview with its own database, storage and KV. Both are skipped while the repo variable `CLOUDFLARE_ACCOUNT_ID` is unset.

Worker settings are in `wrangler.jsonc`. What has to be set by hand:

| Where | Name |
| --- | --- |
| Worker secrets | `EMDASH_ENCRYPTION_KEY`, `TURNSTILE_SECRET` |
| `prod` environment secret | `CLOUDFLARE_API_TOKEN` (Workers, D1, KV and R2 edit) |
| Repo secrets, for previews | `CLOUDFLARE_API_TOKEN`, `PREVIEW_EMDASH_ENCRYPTION_KEY` |
| Repo variable | `CLOUDFLARE_ACCOUNT_ID` |

Mail goes through Cloudflare Email Sending, so the sender domain (`mailFrom` in `src/site.config.ts`) has to be onboarded there.

On a new database, the first person to finish the wizard at `/_emdash/admin/setup` becomes the admin. Passkeys are tied to taraxvoid.com, so run it there as soon as the domain points at this worker.

CI and repo settings come from [voidflow](https://github.com/taraxvoid/voidflow), configured in `voidflow.config.ts`.
