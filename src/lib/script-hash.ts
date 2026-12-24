/** CSP hash of an inline script's exact text. */
export async function scriptHash(code: string): Promise<`sha256-${string}`> {
    const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(code),
    )
    return `sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}`
}
