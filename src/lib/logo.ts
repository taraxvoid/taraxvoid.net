/**
 * The TXV logo: straight-edged capitals with a shallow chisel, drawn here
 * rather than by hand so every word and file shares one set of letters.
 * `node scripts/brand.ts` writes the SVG files; test/unit/logo.test.ts fails
 * when they drift from this.
 *
 * T, X and V keep their order inside TARAXVOID, so the header can close the
 * other letters up between them (src/styles/dossier.css).
 */

type Point = readonly [number, number]

/** Letter height, and the space after each letter. */
const HEIGHT = 100
const GAP = 8
/** Bevel width, and the opacity of a facet squarely facing the light. */
const BEVEL = 5.5
const CONTRAST = 0.26

/** [width, path]. The first contour is the outline, the rest are holes. */
const GLYPHS: Record<string, readonly [number, string]> = {
    t: [90, 'M0 0H90V16L76 30H60V100H30V30H14L0 16Z'],
    a: [90, 'M14 0H76L90 14V100H60V74H30V100H0V14ZM30 28H60V48H30Z'],
    r: [
        90,
        'M0 0H76L90 14V50L80 60L90 72V100H60V76L52 68H30V100H0ZM30 26H60V44H30Z',
    ],
    x: [94, 'M0 0H32L47 28L62 0H94L66 50L94 100H62L47 72L32 100H0L28 50Z'],
    v: [94, 'M0 0H32L47 58L62 0H94L64 100H30Z'],
    o: [90, 'M14 0H76L90 14V86L76 100H14L0 86V14ZM30 28H60V72H30Z'],
    i: [30, 'M0 0H30V100H0Z'],
    d: [90, 'M0 0H70L90 20V80L70 100H0ZM30 28H54L60 34V66L54 72H30Z'],
    n: [90, 'M0 0H30L60 46V0H90V100H60L30 54V100H0Z'],
    e: [84, 'M0 0H84V28H30V38H76V62H30V72H84V100H0Z'],
    s: [90, 'M14 0H90V28H30V36H76L90 50V86L76 100H0V72H60V64H14L0 50V14Z'],
    h: [90, 'M0 0H30V36H60V0H90V100H60V64H30V100H0Z'],
    c: [90, 'M14 0H90V28H30V72H90V100H14L0 86V14Z'],
    m: [110, 'M0 0H30L55 40L80 0H110V100H80V50L55 88L30 50V100H0Z'],
    '.': [28, 'M0 72H28V100H0Z'],
}

const round = (n: number) => Number(n.toFixed(1))
const toPath = (points: readonly Point[]) =>
    `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`

/** Reads the M, L, H, V and Z used above. */
function contours(path: string): Point[][] {
    return path
        .split('Z')
        .filter(Boolean)
        .map((contour) => {
            let x = 0
            let y = 0
            const points: Point[] = []
            for (const [, op, a, b] of contour.matchAll(
                /([MLHV])([\d.]+)(?: ([\d.]+))?/g,
            )) {
                if (op === 'V') y = Number(a)
                else x = Number(a)
                if (b !== undefined) y = Number(b)
                points.push([x, y])
            }
            return points
        })
}

/** Unit normal of each edge, pointing into the letter. */
function normals(points: readonly Point[], hole: boolean): Point[] {
    const next = (i: number) => points[(i + 1) % points.length]
    const area = points.reduce(
        (sum, [x, y], i) => sum + x * next(i)[1] - next(i)[0] * y,
        0,
    )
    const side = area > 0 !== hole ? 1 : -1
    return points.map(([x, y], i) => {
        const [nx, ny] = next(i)
        const length = Math.hypot(nx - x, ny - y)
        return [(-(ny - y) / length) * side, ((nx - x) / length) * side]
    })
}

/** One quad per edge, lit from the top left. */
function facets(points: readonly Point[], hole: boolean) {
    const edge = normals(points, hole)
    const inner = points.map(([x, y], i): Point => {
        const a = edge[(i + edge.length - 1) % edge.length]
        const b = edge[i]
        const mitre = BEVEL / (1 + a[0] * b[0] + a[1] * b[1])
        return [x + (a[0] + b[0]) * mitre, y + (a[1] + b[1]) * mitre]
    })
    return points.map((point, i) => {
        const j = (i + 1) % points.length
        return {
            light: edge[i][0] * 0.55 + edge[i][1] * 0.83,
            path: toPath([point, points[j], inner[j], inner[i]]),
        }
    })
}

/** Width of a word, without the space after its last letter. */
export function wordWidth(word: string): number {
    return [...word].reduce((sum, c) => sum + GLYPHS[c][0] + GAP, 0) - GAP
}

export interface DrawOptions {
    /** Where the word starts. */
    x?: number
    /** Off for sizes where a bevel is less than a pixel. */
    bevel?: boolean
}

/** The word's paths. Letters have no fill, so they inherit one. */
export function drawWord(
    word: string,
    { x = 0, bevel = true }: DrawOptions = {},
): string {
    let letters = ''
    let at = x
    // Facets of equal shade share a path, which keeps the markup small.
    const shades = new Map<string, string>()
    for (const c of word) {
        const [width, glyph] = GLYPHS[c]
        contours(glyph).forEach((contour, i) => {
            const points = contour.map(([px, py]): Point => [px + at, py])
            letters += toPath(points)
            if (!bevel) return
            for (const { light, path } of facets(points, i > 0)) {
                const lit = light > 0
                const opacity = Math.abs(light * CONTRAST).toFixed(2)
                const key = `class="${lit ? 'logo-lit' : 'logo-shade'}" fill="${lit ? '#fff' : '#000'}" fill-opacity="${opacity}"`
                shades.set(key, (shades.get(key) ?? '') + path)
            }
        })
        at += width + GAP
    }
    return `<path fill-rule="evenodd" d="${letters}"/>${[...shades]
        .map(([attributes, d]) => `<path ${attributes} d="${d}"/>`)
        .join('')}`
}

const SVG = 'xmlns="http://www.w3.org/2000/svg"'

/** A word on its own, in currentColor. */
export function wordSvg(word: string): string {
    return `<svg ${SVG} viewBox="0 0 ${wordWidth(word)} ${HEIGHT}" fill="currentColor"><title>${word}</title>${drawWord(word)}</svg>\n`
}

/** TARAXVOID split where the header closes it up into TXV. */
export function headerSvg(): string {
    let x = 0
    const groups = [
        ['t', 'logo-t'],
        ['ara', 'logo-ara'],
        ['xv', 'logo-xv'],
        ['oid', 'logo-oid'],
    ].map(([letters, name]) => {
        const group = `<g class="${name}">${drawWord(letters, { x })}</g>`
        x += wordWidth(letters) + GAP
        return group
    })
    return `<svg ${SVG} viewBox="0 0 ${x - GAP} ${HEIGHT}"><title>taraxvoid</title>${groups.join('')}</svg>\n`
}

/**
 * TXV on a brand-purple tile, 64 units square. The letters are drawn half as
 * tall again: three wide capitals are only a few pixels high in a tab.
 */
export function iconSvg({
    bevel,
    cut,
}: {
    bevel: boolean
    /** Clip two corners like the letters. Off where the OS masks the icon. */
    cut: boolean
}): string {
    const across = 56 / wordWidth('txv')
    const up = across * 1.5
    const top = round(32 - (HEIGHT * up) / 2)
    const tile = cut ? 'M0 0H56L64 8V64H8L0 56Z' : 'M0 0H64V64H0Z'
    return `<svg ${SVG} viewBox="0 0 64 64"><title>TXV</title><path fill="#6d28d9" d="${tile}"/><g fill="#fff" transform="translate(4 ${top}) scale(${across.toFixed(4)} ${up.toFixed(4)})">${drawWord('txv', { bevel })}</g></svg>\n`
}

/** Every generated file, by its path in the repo. */
export function brandFiles(): Record<string, string> {
    return {
        'src/brand/taraxvoid.svg': headerSvg(),
        'brand/txv.svg': wordSvg('txv'),
        'brand/taraxvoid.svg': wordSvg('taraxvoid'),
        'brand/taraxvoid-com.svg': wordSvg('taraxvoid.com'),
        'brand/taraxvoid-net.svg': wordSvg('taraxvoid.net'),
        'brand/txv-sh.svg': wordSvg('txv.sh'),
        'brand/apple-touch-icon.svg': iconSvg({ bevel: true, cut: false }),
        'public/favicon.svg': iconSvg({ bevel: false, cut: true }),
    }
}
