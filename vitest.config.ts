import { getViteConfig } from 'astro/config'

// getViteConfig compiles .astro files, so components can be rendered with the
// Container API (test/pages/status-report.test.ts). `configFile: false` keeps
// astro.config.mjs (Cloudflare, Emdash) out of the test runner.
export default getViteConfig(
    {
        test: {
            passWithNoTests: true,
            include: ['test/{unit,pages}/**/*.test.ts'],
            isolate: false,
        },
    },
    { configFile: false },
)
