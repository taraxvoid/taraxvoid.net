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

    // Fields StatusReport reads below the top level: a gap here used to
    // throw while rendering instead of degrading to "unavailable".
    const repo = {
        name: 'r',
        url: 'https://github.com/o/r',
        delivery: snapshot.delivery,
    }
    test('accepts public repos with full delivery numbers', () => {
        const value = {
            ...snapshot,
            repos: { public: [repo], privateCount: 0 },
        }
        expect(parseStatus(value)?.repos.public).toEqual([repo])
    })
    test.each([
        ['a repo without delivery', { ...repo, delivery: undefined }],
        [
            'a repo without lead time',
            { ...repo, delivery: { ...snapshot.delivery, leadTime: null } },
        ],
        ['a javascript: repo link', { ...repo, url: 'javascript:alert(1)' }],
        ['a relative repo link', { ...repo, url: '/x' }],
    ])('rejects %s', (_, bad) => {
        expect(
            parseStatus({
                ...snapshot,
                repos: { public: [bad], privateCount: 0 },
            }),
        ).toBeNull()
    })
    test.each([
        [
            'an uptime target with a data: link',
            {
                ...snapshot,
                uptime: [{ ...snapshot.uptime[0], url: 'data:,x' }],
            },
        ],
        ['an uptime entry that is not an object', { ...snapshot, uptime: [1] }],
        [
            'missing renovateTimeOpen',
            {
                ...snapshot,
                supplyChain: {
                    ...snapshot.supplyChain,
                    renovateTimeOpen: undefined,
                },
            },
        ],
        [
            'a missing CI duration',
            {
                ...snapshot,
                delivery: { ...snapshot.delivery, ciDuration: undefined },
            },
        ],
        ['a non-string warning', { ...snapshot, warnings: [{}] }],
    ])('rejects %s', (_, value) => {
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
