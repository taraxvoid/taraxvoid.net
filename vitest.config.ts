import { getViteConfig } from 'astro/config'

// Emdash's integration generates this module, and it isn't loaded here (see
// below). Stub what it exports with no cache configured, or Emdash logs the
// failed import whenever a test reaches a content query.
const objectCache = 'virtual:emdash/object-cache'

// getViteConfig compiles .astro files, so components can be rendered with the
// Container API (test/pages/status-report.test.ts). `configFile: false` keeps
// astro.config.mjs (Cloudflare, Emdash) out of the test runner.
export default getViteConfig(
    {
        plugins: [
            {
                name: 'stub-emdash-object-cache',
                resolveId: (id) => (id === objectCache ? `\0${id}` : undefined),
                load: (id) =>
                    id === `\0${objectCache}`
                        ? 'export const createObjectCache = undefined; export const objectCacheConfig = {}'
                        : undefined,
            },
        ],
        test: {
            passWithNoTests: true,
            include: ['test/{unit,pages}/**/*.test.ts'],
            isolate: false,
        },
    },
    { configFile: false },
)
