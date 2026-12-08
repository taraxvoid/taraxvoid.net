/// <reference types="astro/client" />

// Injected by vite `define` in astro.config.mjs.
declare const __GIT_REV__: string
declare const __GIT_SHA__: string

// Secrets are set with `wrangler secret put` and only appear in generated types
// when a local .dev.vars exists, so declare them here for CI.
declare namespace Cloudflare {
    interface Env {
        TURNSTILE_SECRET: string
    }
}
