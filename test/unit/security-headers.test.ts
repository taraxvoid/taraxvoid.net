import { describe, expect, it } from 'vitest'
import { securityHeaders } from '../../src/lib/security-headers'

describe('securityHeaders', () => {
    it('sends HSTS only over https', () => {
        expect(securityHeaders(true)['Strict-Transport-Security']).toBe(
            'max-age=31536000',
        )
        expect(securityHeaders(false)).not.toHaveProperty(
            'Strict-Transport-Security',
        )
    })

    it('blocks sniffing and framing by other sites', () => {
        const h = securityHeaders(true)
        expect(h['X-Content-Type-Options']).toBe('nosniff')
        expect(h['X-Frame-Options']).toBe('SAMEORIGIN')
        expect(h['Content-Security-Policy']).toBe("frame-ancestors 'self'")
    })

    it('turns off device APIs and topics', () => {
        const policy = securityHeaders(true)['Permissions-Policy']
        for (const api of ['camera=()', 'microphone=()', 'browsing-topics=()'])
            expect(policy).toContain(api)
    })
})
