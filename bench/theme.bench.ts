import { describe, test } from 'vitest'
import * as theme from '../src/lib/theme'

// Local references: calls through an import go through a module getter,
// which would be part of the measurement.
const { applyPreference, readStoredPreference, resolveTheme, themeColorFor } =
    theme

// What ThemeToggle runs on load and on each toggle click.
const storage = new Map<string, string>([['theme', 'dark']])
const store = { getItem: (key: string) => storage.get(key) ?? null }
const attributes = new Map<string, string>()
const root = {
    setAttribute: (name: string, value: string) => {
        attributes.set(name, value)
    },
    removeAttribute: (name: string) => {
        attributes.delete(name)
    },
}

describe('theme', () => {
    test('apply stored theme', async ({ bench }) => {
        await bench('read, apply and resolve the stored theme', () => {
            const preference = readStoredPreference(store)
            applyPreference(root, preference)
            return [
                resolveTheme(preference, true),
                themeColorFor(preference, 'light'),
                themeColorFor(preference, 'dark'),
            ]
        }).run()
    })
})
