import { describe, expect, test } from 'vitest'
import { publicPaths } from '../e2e/paths'

describe('publicPaths', () => {
    test('lists the always-on pages', () => {
        expect(publicPaths()).toEqual([
            '/',
            '/privacy',
            '/terms',
            '/accessibility',
            '/resume',
            '/resume/bay',
            '/status',
        ])
    })

    test('adds /contact only when the contact form is enabled', () => {
        expect(publicPaths({ contact: true })).toEqual([
            ...publicPaths(),
            '/contact',
        ])
    })

    test('adds /sub-processors only when that page is enabled', () => {
        expect(publicPaths({ subProcessors: true })).toEqual([
            ...publicPaths(),
            '/sub-processors',
        ])
    })
})
