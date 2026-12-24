/**
 * Write the logo files drawn by src/lib/logo.ts, and the logo inside the
 * social card.
 *
 * Usage: node scripts/brand.ts
 *
 * The PNG and ICO files are rendered from these by hand with
 * @resvg/resvg-js: brand/apple-touch-icon.svg at 180px, public/favicon.svg
 * at 16, 32 and 48px, and brand/og.svg (see the note in that file).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { brandFiles, drawWord } from '../src/lib/logo.ts'

for (const [path, svg] of Object.entries(brandFiles())) {
    writeFileSync(path, svg)
}

const card = readFileSync('brand/og.svg', 'utf8')
writeFileSync(
    'brand/og.svg',
    card.replace(
        /(<g id="logo"[^>]*>)[\s\S]*?(<\/g>)/,
        (_, open, close) => `${open}${drawWord('txv.sh')}${close}`,
    ),
)
