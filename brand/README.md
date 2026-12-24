# Brand files

`scripts/build-brand.ts` draws the logo and the SVGs made from it.
Change a letter there, then run:

```sh
aube exec vitest run test/unit/brand.test.ts -u
```

Three files in `public/` are rendered from those SVGs by hand:

- `og.png` (1200x630) from `brand/og.svg`, with the fonts in
  `public/fonts/redaction`
- `apple-touch-icon.png` (180x180) from `brand/apple-touch-icon.svg`
- `favicon.ico` (32x32 and 48x48) from `public/favicon.svg`

The favicon uses the flat letters because the bevel blurs below 48px.
