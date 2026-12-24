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

// Literal paths, not a loop: static analysis flags a non-literal
// writeFileSync argument. test/unit/logo.test.ts fails if one is missing.
const files = brandFiles()
writeFileSync('src/brand/taraxvoid.svg', files['src/brand/taraxvoid.svg'])
writeFileSync('brand/txv.svg', files['brand/txv.svg'])
writeFileSync('brand/taraxvoid.svg', files['brand/taraxvoid.svg'])
writeFileSync('brand/taraxvoid-com.svg', files['brand/taraxvoid-com.svg'])
writeFileSync('brand/taraxvoid-net.svg', files['brand/taraxvoid-net.svg'])
writeFileSync('brand/txv-sh.svg', files['brand/txv-sh.svg'])
writeFileSync('brand/apple-touch-icon.svg', files['brand/apple-touch-icon.svg'])
writeFileSync('public/favicon.svg', files['public/favicon.svg'])

const card = readFileSync('brand/og.svg', 'utf8')
writeFileSync(
    'brand/og.svg',
    card.replace(
        /(<g id="logo"[^>]*>)[\s\S]*?(<\/g>)/,
        (_, open, close) => `${open}${drawWord('txv.sh')}${close}`,
    ),
)
