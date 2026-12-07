/**
 * Reading voidlight's /status.json (github.com/taraxvoid/voidlight,
 * src/schema.ts) for the /status page and the home page's live numbers.
 * Fetched server-side, so visitors make no third-party request. Anything
 * unexpected degrades to "unavailable" rather than a broken page.
 */

export interface Distribution {
    median: number | null
    p90: number | null
    samples: number
}

export interface Delivery {
    deploys: number
    deploysPerWeek: number | null
    leadTime: Distribution
    changeFailureRate: { rate: number | null; failed: number; total: number }
    timeToRestore: Distribution & { currentlyRed: number }
    ciDuration: Distribution
}

export interface UptimeTarget {
    name: string
    url: string
    up: boolean | null
    status: number | null
    latencyMs: number | null
    checkedAt: string | null
    uptime24h: number | null
    uptime30d: number | null
}

export interface StatusSnapshot {
    version: 1
    generatedAt: string
    windowDays: number
    repos: {
        public: { name: string; url: string; delivery: Delivery }[]
        privateCount: number
    }
    delivery: Delivery
    supplyChain: {
        renovateMerged: number
        renovateTimeOpen: Distribution
        pinnedRefs: { pinned: number; total: number; rate: number | null }
        findings: { zizmor: number | null; gitleaks: number | null }
    }
    uptime: UptimeTarget[]
    warnings: string[]
    /** Agent spend containment; null or absent until published. */
    spend?: Spend | null
}

export interface Spend {
    generatedAt: string
    stale: boolean
    tiers: { id: string; dayUsed: number | null; monthUsed: number | null }[]
    allowlistsInSync: boolean
    creditLow: boolean
    cards: {
        total: number
        merchantLocked: number
        capped: number
        capCoversGuardrails: boolean | null
        declines30d: number
    } | null
}

const isRate = (v: unknown) =>
    v === null || (typeof v === 'number' && Number.isFinite(v))

/** A spend section this page can render, else null (never fails the page). */
export function parseSpend(value: unknown): Spend | null {
    if (!isObject(value)) return null
    const { tiers, cards } = value
    const ok =
        typeof value.generatedAt === 'string' &&
        typeof value.stale === 'boolean' &&
        typeof value.allowlistsInSync === 'boolean' &&
        typeof value.creditLow === 'boolean' &&
        Array.isArray(tiers) &&
        tiers.every(
            (t) =>
                isObject(t) &&
                typeof t.id === 'string' &&
                isRate(t.dayUsed) &&
                isRate(t.monthUsed),
        ) &&
        (cards === null ||
            (isObject(cards) &&
                ['total', 'merchantLocked', 'capped', 'declines30d'].every(
                    (k) => typeof cards[k] === 'number',
                )))
    return ok ? (value as unknown as Spend) : null
}

const isObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null

/** The snapshot if it is one this page understands, else null. */
export function parseStatus(value: unknown): StatusSnapshot | null {
    if (!isObject(value) || value.version !== 1) return null
    const { delivery, supplyChain, repos, uptime, warnings } = value
    if (
        typeof value.generatedAt !== 'string' ||
        Number.isNaN(Date.parse(value.generatedAt)) ||
        typeof value.windowDays !== 'number' ||
        !isObject(delivery) ||
        !isObject(delivery.changeFailureRate) ||
        !isObject(delivery.leadTime) ||
        !isObject(delivery.timeToRestore) ||
        !isObject(delivery.ciDuration) ||
        !isObject(supplyChain) ||
        !isObject(supplyChain.pinnedRefs) ||
        !isObject(supplyChain.findings) ||
        !isObject(repos) ||
        !Array.isArray(repos.public) ||
        !Array.isArray(uptime) ||
        !Array.isArray(warnings)
    ) {
        return null
    }
    return {
        ...(value as unknown as StatusSnapshot),
        spend: parseSpend(value.spend),
    }
}

export type StatusResult =
    | { ok: true; snapshot: StatusSnapshot }
    | { ok: false; reason: string }

export async function fetchStatus(
    url: string,
    fetcher: typeof fetch = fetch,
    timeoutMs = 3000,
): Promise<StatusResult> {
    try {
        const res = await fetcher(url, {
            headers: { Accept: 'application/json' },
            redirect: 'error',
            signal: AbortSignal.timeout(timeoutMs),
            // Workers: share one upstream fetch per five minutes per colo.
            cf: { cacheTtl: 300, cacheEverything: true },
        } as RequestInit)
        if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` }
        const snapshot = parseStatus(await res.json())
        return snapshot
            ? { ok: true, snapshot }
            : { ok: false, reason: 'unexpected format' }
    } catch {
        return { ok: false, reason: 'unreachable' }
    }
}

export function formatDuration(seconds: number | null): string {
    if (seconds === null) return 'no data'
    if (seconds < 90) return `${Math.round(seconds)} s`
    if (seconds < 90 * 60) return `${Math.round(seconds / 60)} min`
    if (seconds < 48 * 3600) return `${(seconds / 3600).toFixed(1)} h`
    return `${(seconds / 86400).toFixed(1)} days`
}

export function formatPercent(rate: number | null, places = 1): string {
    return rate === null ? 'no data' : `${(rate * 100).toFixed(places)}%`
}

/** Mean of the targets' 30-day uptime, ignoring targets with no data. */
export function fleetUptime(targets: UptimeTarget[]): number | null {
    const rates = targets
        .map((t) => t.uptime30d)
        .filter((r): r is number => r !== null)
    return rates.length === 0
        ? null
        : rates.reduce((a, b) => a + b, 0) / rates.length
}

export interface Headline {
    label: string
    value: string
    detail: string
}

/** The four DORA numbers, worded for someone skimming. */
export function headlines(s: StatusSnapshot): Headline[] {
    const d = s.delivery
    const cfr = d.changeFailureRate
    return [
        {
            label: 'Deploys per week',
            value:
                d.deploysPerWeek === null
                    ? 'no data'
                    : String(d.deploysPerWeek),
            detail: `${d.deploys} in the last ${s.windowDays} days`,
        },
        {
            label: 'Lead time (median)',
            value: formatDuration(d.leadTime.median),
            detail: `PR opened to deployed; p90 ${formatDuration(d.leadTime.p90)}`,
        },
        {
            label: 'Change failure rate',
            value: formatPercent(cfr.rate),
            detail: `${cfr.failed} of ${cfr.total} changes failed in the pipeline`,
        },
        {
            label: 'Time to restore (median)',
            value: formatDuration(d.timeToRestore.median),
            detail:
                d.timeToRestore.currentlyRed > 0
                    ? `${d.timeToRestore.currentlyRed} ${d.timeToRestore.currentlyRed === 1 ? 'pipeline' : 'pipelines'} red right now`
                    : `${d.timeToRestore.samples} ${d.timeToRestore.samples === 1 ? 'recovery' : 'recoveries'}; none red now`,
        },
    ]
}
