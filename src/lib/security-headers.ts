/**
 * Security response headers for every page the Worker renders (#32, from
 * #30). public/_headers only reaches static assets on Workers, so the
 * middleware sets these on rendered responses too; keep the two in step.
 *
 * Framing is limited to this origin rather than refused outright, so the
 * Emdash admin can still show the site in its own preview frame.
 */
export function securityHeaders(https: boolean): Record<string, string> {
    return {
        ...(https ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy':
            'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Content-Security-Policy': "frame-ancestors 'self'",
    }
}
