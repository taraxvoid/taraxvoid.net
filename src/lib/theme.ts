/**
 * Light / dark theme handling, no library.
 *
 * "system" means no `data-theme` attribute and nothing stored, so the CSS
 * follows `prefers-color-scheme` on its own (and keeps doing so with JS off).
 * An explicit choice sets `data-theme` on <html> and is kept in localStorage.
 *
 * `themeInitScript` repeats the read/apply steps as the blocking script
 * HeadMeta.astro inlines, so the theme is set before first paint. Keep the
 * two in sync.
 */

import { scriptLiteral } from './script-literal'

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'
export const THEME_ATTRIBUTE = 'data-theme'

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem' | 'removeItem'>
type ThemeRoot = {
    setAttribute(name: string, value: string): void
    removeAttribute(name: string): void
}

export function parsePreference(value: unknown): ThemePreference {
    return value === 'light' || value === 'dark' || value === 'system'
        ? value
        : 'system'
}

// Storage can be missing or throw (private windows, blocked site data).
export function readStoredPreference(
    storage: ReadableStorage | null | undefined,
): ThemePreference {
    try {
        return parsePreference(storage?.getItem(THEME_STORAGE_KEY))
    } catch {
        return 'system'
    }
}

export function writeStoredPreference(
    storage: WritableStorage | null | undefined,
    preference: ThemePreference,
): void {
    try {
        if (preference === 'system') storage?.removeItem(THEME_STORAGE_KEY)
        else storage?.setItem(THEME_STORAGE_KEY, preference)
    } catch {
        // Nothing to do: the choice still applies for this page view.
    }
}

export function applyPreference(
    root: ThemeRoot,
    preference: ThemePreference,
): void {
    if (preference === 'system') root.removeAttribute(THEME_ATTRIBUTE)
    else root.setAttribute(THEME_ATTRIBUTE, preference)
}

export function resolveTheme(
    preference: ThemePreference,
    prefersDark: boolean,
): ResolvedTheme {
    if (preference === 'system') return prefersDark ? 'dark' : 'light'
    return preference
}

/**
 * The header button's next preference. Landing back on what the browser
 * prefers returns to "system", so the site keeps following the browser until
 * the visitor picks against it.
 */
export function togglePreference(
    preference: ThemePreference,
    prefersDark: boolean,
): ThemePreference {
    const next =
        resolveTheme(preference, prefersDark) === 'dark' ? 'light' : 'dark'
    return next === resolveTheme('system', prefersDark) ? 'system' : next
}

// Browser chrome colors. Keep in sync with --bg in src/styles/global.css.
export const THEME_COLORS: Record<ResolvedTheme, string> = {
    light: '#dcdad4',
    dark: '#2b2935',
}

// Each <meta name="theme-color"> is tagged with the scheme it serves via a
// media query; an explicit choice overrides both of them.
export function themeColorFor(
    preference: ThemePreference,
    metaScheme: ResolvedTheme,
): string {
    return THEME_COLORS[preference === 'system' ? metaScheme : preference]
}

/** The blocking script for <head>, as text so the page's CSP can hash it. */
export function themeInitScript(): string {
    return `try{var t=localStorage.getItem(${scriptLiteral(THEME_STORAGE_KEY)});if(t==="light"||t==="dark"){document.documentElement.setAttribute("${THEME_ATTRIBUTE}",t);document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",${scriptLiteral(THEME_COLORS)}[t])})}}catch(e){}`
}
