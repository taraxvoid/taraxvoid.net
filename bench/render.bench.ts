import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { describe, expect, test } from 'vitest'
import IndexPage from '../src/pages/index.astro'
import ResumePage from '../src/pages/resume.astro'

// Server rendering of each page, the work `astro build` does per route.
describe('render', () => {
    test('pages', async ({ bench }) => {
        const container = await AstroContainer.create({
            astroConfig: { site: 'https://taraxvoid.net' },
        })
        const render = (page: typeof IndexPage, path: string) =>
            container.renderToString(page, {
                request: new Request(`https://taraxvoid.net${path}`),
            })

        // Both pages render in full, not an error page.
        expect(await render(IndexPage, '/')).toContain('Tara \\X/ Void')
        expect(await render(ResumePage, '/resume')).toContain('Resume |')

        await bench.compare(
            bench('render /', () => render(IndexPage, '/')),
            bench('render /resume', () => render(ResumePage, '/resume')),
        )
    })
})
