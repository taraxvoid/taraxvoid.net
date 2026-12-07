import { describe, expect, test } from 'vitest'
import {
    fetchStatus,
    fleetUptime,
    formatDuration,
    formatPercent,
    headlines,
    parseStatus,
    type StatusSnapshot,
} from '../../src/lib/status'

const dist = (median: number | null) => ({ median, p90: median, samples: 3 })
const snapshot: StatusSnapshot = {
    version: 1,
    generatedAt: '2026-10-06T15:00:00.000Z',
    windowDays: 30,
    repos: { public: [], privateCount: 2 },
    delivery: {
        deploys: 40,
        deploysPerWeek: 9.33,
        leadTime: dist(1800),
        changeFailureRate: { rate: 0.05, failed: 2, total: 40 },
        timeToRestore: { ...dist(720), currentlyRed: 0 },
        ciDuration: dist(240),
    },
    supplyChain: {
        renovateMerged: 4,
        renovateTimeOpen: dist(3600),
        pinnedRefs: { pinned: 30, total: 30, rate: 1 },
        findings: { zizmor: null, gitleaks: null },
    },
    uptime: [
        {
            name: 'a',
            url: 'https://a/',
            up: true,
            status: 200,
            latencyMs: 80,
            checkedAt: '2026-10-06T15:00:00.000Z',
            uptime24h: 1,
            uptime30d: 0.999,
        },
        {
            name: 'b',
            url: 'https://b/',
            up: null,
            status: null,
            latencyMs: null,
            checkedAt: null,
            uptime24h: null,
            uptime30d: null,
        },
    ],
    warnings: [],
}

describe('parseStatus', () => {
    test('accepts a version 1 snapshot', () => {
        expect(parseStatus(snapshot)).toEqual({ ...snapshot, spend: null })
    })
    test('keeps the snapshot but drops a malformed spend section', () => {
        const parsed = parseStatus({ ...snapshot, spend: { tiers: 'x' } })
        expect(parsed).not.toBeNull()
        expect(parsed?.spend).toBeNull()
    })
    test('keeps a well-formed spend section', () => {
        const spend = {
            generatedAt: '2026-10-06T12:00:00.000Z',
            stale: false,
            tiers: [{ id: 'tier0', dayUsed: 0.1, monthUsed: null }],
            allowlistsInSync: true,
            creditLow: false,
            cards: null,
        }
        expect(parseStatus({ ...snapshot, spend })?.spend).toEqual(spend)
    })
    test.each([
        null,
        'x',
        { ...snapshot, version: 2 },
        { ...snapshot, generatedAt: 'nope' },
        { ...snapshot, delivery: undefined },
        { ...snapshot, uptime: {} },
    ])('rejects %#', (value) => {
        expect(parseStatus(value)).toBeNull()
    })
})

describe('fetchStatus', () => {
    const respond = (body: unknown, status = 200) =>
        (async () => Response.json(body, { status })) as typeof fetch

    test('ok with a valid snapshot', async () => {
        const r = await fetchStatus('https://s/status.json', respond(snapshot))
        expect(r.ok).toBe(true)
    })
    test('degrades on HTTP errors, bad JSON and network failure', async () => {
        expect(await fetchStatus('u', respond({}, 503))).toEqual({
            ok: false,
            reason: 'HTTP 503',
        })
        expect(await fetchStatus('u', respond({ version: 9 }))).toEqual({
            ok: false,
            reason: 'unexpected format',
        })
        const boom = (async () => {
            throw new Error('down')
        }) as typeof fetch
        expect(await fetchStatus('u', boom)).toEqual({
            ok: false,
            reason: 'unreachable',
        })
    })
})

describe('formatting', () => {
    test('durations', () => {
        expect(formatDuration(null)).toBe('no data')
        expect(formatDuration(30)).toBe('30 s')
        expect(formatDuration(720)).toBe('12 min')
        expect(formatDuration(5400)).toBe('1.5 h')
        expect(formatDuration(3 * 86400)).toBe('3.0 days')
    })
    test('percent', () => {
        expect(formatPercent(null)).toBe('no data')
        expect(formatPercent(0.05)).toBe('5.0%')
    })
    test('fleet uptime ignores targets with no data', () => {
        expect(fleetUptime(snapshot.uptime)).toBe(0.999)
        expect(fleetUptime([])).toBeNull()
    })
    test('headlines include failures', () => {
        const h = headlines(snapshot)
        expect(h.map((x) => x.label)).toEqual([
            'Deploys per week',
            'Lead time (median)',
            'Change failure rate',
            'Time to restore (median)',
        ])
        expect(h[2]?.detail).toBe('2 of 40 changes failed in the pipeline')
    })
})
