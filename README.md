# taraxvoid.net

<a href="https://github.com/taraxvoid/voidflow">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/CI-voidflow-8b8fd9?labelColor=2b2d3a&style=flat">
    <img alt="CI: voidflow" src="https://img.shields.io/badge/CI-voidflow-5a5fb8?labelColor=3a3d4d&style=flat">
  </picture>
</a>

Portfolio and resume site for Tara \X/ V01D, live at <https://taraxvoid.net>.

Built with [Astro](https://astro.build) and Tailwind CSS. Pages are static; the one server route, the contact form, runs on Cloudflare Workers.

## Development

Install the pinned tools with [mise](https://mise.jdx.dev), then:

```sh
mise install
bun install
bun run dev
```

The dev server runs at <http://localhost:4321>.

### Contact form

The form works locally with Cloudflare's Turnstile test keys. The dev build already uses the test site key; put the matching secret in `.dev.vars` (gitignored):

```sh
TURNSTILE_SECRET=1x0000000000000000000000000000000AA
TURNSTILE_HOSTNAMES=example.com
```

`example.com` is the hostname Cloudflare returns for test keys.

## Checks

| Command | What it does |
| --- | --- |
| `bun run lint` | Biome lint and format check (`bun run format` fixes) |
| `bun run check` | Generates Worker types, then type checks |
| `bun run test:unit` | Vitest unit tests |
| `bun run test:e2e:full` | Playwright on mobile and desktop, Chrome and Safari |
| `bun run test:e2e:a11y` | axe accessibility tests |
| `bun run test:e2e:lighthouse` | Lighthouse SEO and performance budgets |
| `bun run test` | Build, type check, unit and e2e tests (not a11y or Lighthouse) |

The Playwright commands test the built site. Install the browsers once, and build before each run:

```sh
bunx playwright install chromium webkit
bun run build
```

## Editing content

- **Projects:** `src/data/projects.ts`
- **Home page intro:** `src/pages/index.astro` and `src/components/Pitch.astro`
- **Summary for LLMs:** `public/llms.txt`
- **Resume:** don't edit it here. `src/data/resume.json`, `public/resume.md` and `public/resume.pdf` are copied from the `taraxvoid/resumes` repo by the [vendor-resume workflow](.github/workflows/vendor-resume.yml), which opens a PR when they change.

The resume is published at `/resume`, `/resume.json`, `/resume.md` and `/resume.pdf`.

## Deployment

Every push to `main` deploys to production once CI passes. There are no PR previews.

Worker settings are in `wrangler.jsonc`. The contact form also needs the `TURNSTILE_SECRET` secret, set once with `wrangler secret put TURNSTILE_SECRET`.

CI and repo settings come from [voidflow](https://github.com/taraxvoid/voidflow), configured in `voidflow.config.ts`.
