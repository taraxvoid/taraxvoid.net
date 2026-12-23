import codspeedPlugin from '@codspeed/vitest-plugin'
import tailwindcss from '@tailwindcss/vite'
import { getViteConfig } from 'astro/config'

// Benchmarks only: `bun run bench`. Loads the Astro compiler so the bench
// files can import .astro pages, but not astro.config.mjs: its Cloudflare
// adapter starts its own dev server, which vitest cannot share.
export default getViteConfig(
    {
        plugins: [codspeedPlugin(), tailwindcss()],
        define: {
            __GIT_REV__: JSON.stringify('bench'),
            __GIT_SHA__: JSON.stringify('bench'),
        },
        test: {
            include: ['bench/**/*.bench.ts'],
        },
    },
    { configFile: false, site: 'https://taraxvoid.net', logLevel: 'warn' },
)
