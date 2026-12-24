/**
 * Draws the taraxvoid logo (#51) and writes every file made from it:
 * the header's parts, the full wordmark, the favicon and the two sources
 * rendered to PNG (see brand/README.md). Run `node scripts/build-brand.ts`
 * after changing a letter; test/unit/brand.test.ts fails if a file is stale.
 *
 * Letters are heavy chamfered caps on a 100-unit height, with a shallow bevel
 * lit from the top left: flat facets of translucent white and black over
 * `currentColor`, so one file follows the theme.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

type Point = [number, number]

const HEIGHT = 100
const GAP = 8
/** Bevel width in units, and the opacity of a facet squarely in the light. */
const BEVEL = 5.5
const CONTRAST = 0.26
const PURPLE = '#6d28d9'

/** Width, then contours: the outline first, holes after it. */
const LETTERS: Record<string, [number, string]> = {
    t: [90, 'M0 0H90V16L76 30H60V100H30V30H14L0 16Z'],
    a: [90, 'M14 0H76L90 14V100H60V74H30V100H0V14Z M30 28H60V48H30Z'],
    r: [
        90,
        'M0 0H76L90 14V50L80 60L90 72V100H60V76L52 68H30V100H0Z M30 26H60V44H30Z',
    ],
    x: [94, 'M0 0H32L47 28L62 0H94L66 50L94 100H62L47 72L32 100H0L28 50Z'],
    v: [94, 'M0 0H32L47 58L62 0H94L64 100H30Z'],
    o: [90, 'M14 0H76L90 14V86L76 100H14L0 86V14Z M30 28H60V72H30Z'],
    i: [30, 'M0 0H30V100H0Z'],
    d: [90, 'M0 0H70L90 20V80L70 100H0Z M30 28H54L60 34V66L54 72H30Z'],
}

const round = (n: number) => Number(n.toFixed(2))

const toPath = (points: Point[]) =>
    `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`

function contours(path: string): Point[][] {
    return path
        .split('Z')
        .filter((part) => part.trim())
        .map((part) => {
            let x = 0
            let y = 0
            const points: Point[] = []
            for (const [, op, a, b] of part.matchAll(
                /([MLHV])(\d+)(?: (\d+))?/g,
            )) {
                if (op === 'H') x = Number(a)
                else if (op === 'V') y = Number(a)
                else {
                    x = Number(a)
                    y = Number(b)
                }
                points.push([x, y])
            }
            return points
        })
}

/** Unit normals pointing into the letter, one per edge. */
function normals(points: Point[], hole: boolean): Point[] {
    const next = (i: number) => points[(i + 1) % points.length]
    const area = points.reduce(
        (sum, [x, y], i) => sum + x * next(i)[1] - next(i)[0] * y,
        0,
    )
    const sign = (area > 0 ? 1 : -1) * (hole ? -1 : 1)
    return points.map(([x, y], i) => {
        const [nx, ny] = next(i)
        const length = Math.hypot(nx - x, ny - y)
        return [(-(ny - y) / length) * sign, ((nx - x) / length) * sign]
    })
}

/** Each corner moved inward to where its two inset edges meet. */
function inset(points: Point[], edges: Point[]): Point[] {
    return points.map(([x, y], i) => {
        const a = edges[(i + edges.length - 1) % edges.length]
        const b = edges[i]
        const scale = BEVEL / (1 + a[0] * b[0] + a[1] * b[1])
        return [x + (a[0] + b[0]) * scale, y + (a[1] + b[1]) * scale]
    })
}

/** The letters of `word`; flat leaves the bevel out, for small sizes. */
export function draw(word: string, { flat = false } = {}) {
    let width = 0
    let outline = ''
    const facets = new Map<string, string>()
    for (const letter of word) {
        const [advance, path] = LETTERS[letter]
        for (const [index, contour] of contours(path).entries()) {
            const points = contour.map(([x, y]): Point => [x + width, y])
            const edges = normals(points, index > 0)
            const inner = inset(points, edges)
            outline += toPath(points)
            for (const [i, edge] of edges.entries()) {
                const light = edge[0] * 0.55 + edge[1] * 0.83
                const opacity = round(Math.abs(light) * CONTRAST)
                const key = `fill="${light > 0 ? '#fff' : '#000'}" fill-opacity="${opacity}"`
                const j = (i + 1) % points.length
                const facet = toPath([points[i], points[j], inner[j], inner[i]])
                facets.set(key, (facets.get(key) ?? '') + facet)
            }
        }
        width += advance + GAP
    }
    const bevel = [...facets].map(([fill, d]) => `<path ${fill} d="${d}"/>`)
    return {
        /** Without the gap after the last letter. */
        width: width - GAP,
        markup:
            `<path fill-rule="evenodd" d="${outline}"/>` +
            (flat ? '' : bevel.join('')),
    }
}

function file(word: string, trailingGap: boolean) {
    const { width, markup } = draw(word)
    const box = `0 0 ${width + (trailingGap ? GAP : 0)} ${HEIGHT}`
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="currentColor"><title>${word}</title>${markup}</svg>\n`
}

/** `txv` in white on purple. `cut` clips two corners (iOS rounds its own). */
function icon({ flat, cut }: { flat: boolean; cut: boolean }) {
    const { width, markup } = draw('txv', { flat })
    const scale = round((cut ? 56 : 48) / width)
    const x = round((64 - width * scale) / 2)
    const y = round((64 - HEIGHT * scale) / 2)
    const tile = cut ? 'M0 0H54L64 10V64H10L0 54Z' : 'M0 0H64V64H0Z'
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>TXV</title><path fill="${PURPLE}" d="${tile}"/><g fill="#fff" transform="translate(${x} ${y}) scale(${scale})">${markup}</g></svg>\n`
}

const root = new URL('../', import.meta.url)
const OG = 'brand/og.svg'

/** Every generated file, by path from the repo root. */
export function brandFiles(): Record<string, string> {
    const files: Record<string, string> = {
        'src/brand/taraxvoid.svg': file('taraxvoid', false),
        'public/favicon.svg': icon({ flat: true, cut: true }),
        'brand/apple-touch-icon.svg': icon({ flat: false, cut: false }),
        [OG]: readFileSync(new URL(OG, root), 'utf8').replace(
            /(<g id="logo"[^>]*>)[\s\S]*?(<\/g>)/,
            (_, open, close) => open + draw('taraxvoid').markup + close,
        ),
    }
    for (const part of ['t', 'ara', 'x', 'v', 'oid']) {
        files[`src/brand/logo/${part}.svg`] = file(part, part !== 'oid')
    }
    return files
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    for (const [path, content] of Object.entries(brandFiles())) {
        writeFileSync(new URL(path, root), content)
    }
}
