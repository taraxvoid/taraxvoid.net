import { describe, expect, test } from 'vitest'
import { scriptLiteral } from '../../src/lib/script-literal'

describe('scriptLiteral', () => {
    test('cannot close the script element or break the line', () => {
        const out = scriptLiteral('</script>\u2028')
        expect(out).not.toMatch(/[<>/\u2028]/)
    })

    test('means the same value to JavaScript', () => {
        const value = { host: 'https://example.com', odd: '</a>\u2029' }
        expect(new Function(`return ${scriptLiteral(value)}`)()).toEqual(value)
    })
})
