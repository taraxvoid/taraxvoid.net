import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { describe, expect, test } from 'vitest'
import StatusReport from '../../src/components/StatusReport.astro'
import { parseStatus } from '../../src/lib/status'
import fixture from './status-fixture.json'

// The status page renders live data that e2e can't reach (no network in
// CI), so its happy path is rendered here from a recorded voidlight snapshot.
const render = async (status: unknown) => {
    const container = await AstroContainer.create()
    return container.renderToString(StatusReport, { props: { status } })
}

describe('StatusReport', () => {
    test('the fixture is a snapshot the site accepts', () => {
        expect(parseStatus(fixture)).not.toBeNull()
    })

    test('renders every section from a snapshot, failures included', async () => {
        const snapshot = parseStatus(fixture)
        const html = await render({ ok: true, snapshot })
        for (const text of [
            'Deploys per week',
            'Change failure rate',
            '1 of 95 changes failed in the pipeline',
            'taraxvoid/voidflow',
            '3 private',
            'Supply chain',
            '100.0% (25 of 25)',
            'not reported',
            'Down',
            '99.71%',
            'Gaps in this snapshot',
            '1 private repository could not be read',
            'Coding-agent spend',
            'tier1',
            '42%',
            'No AI-vendor card yet',
            '3 of 3',
        ]) {
            expect(html).toContain(text)
        }
    })

    test('degrades to a message, not an error, when unavailable', async () => {
        const html = await render({ ok: false, reason: 'HTTP 503' })
        expect(html).toContain('answering right now (HTTP 503)')
        expect(html).not.toContain('Deploys per week')
    })
})

test('omits the spend section until one is published', async () => {
    const html = await render({
        ok: true,
        snapshot: parseStatus({ ...fixture, spend: null }),
    })
    expect(html).not.toContain('Coding-agent spend')
})
