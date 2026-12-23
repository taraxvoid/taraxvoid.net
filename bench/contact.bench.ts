import { describe, test } from 'vitest'
import * as contact from '../src/lib/contact'

// Local references: calls through an import go through a module getter,
// which would be part of the measurement.
const { buildEmail, parseContact } = contact

// Every POST to /api/contact goes through parseContact before any I/O.
const form = (fields: Record<string, string>) => {
    const data = new FormData()
    for (const [key, value] of Object.entries(fields)) data.set(key, value)
    return data
}

const message =
    'Hi! Saw your work on supply-chain security for CI and would love to chat about a platform role on our team.'

const withEmail = form({
    message,
    email: '  someone.long-name@example.co.uk ',
    website: '',
    'cf-turnstile-response': 'x'.repeat(800),
})
const withoutEmail = form({ message, website: '' })
const bot = form({ message, website: 'http://spam.example' })
const badEmail = form({ message, email: 'not an email', website: '' })

describe('contact', () => {
    test('parseContact', async ({ bench }) => {
        await bench.compare(
            bench('parseContact with email', () => parseContact(withEmail)),
            bench('parseContact without email', () =>
                parseContact(withoutEmail),
            ),
            bench('parseContact honeypot bot', () => parseContact(bot)),
            bench('parseContact invalid email', () => parseContact(badEmail)),
        )
    })

    test('buildEmail', async ({ bench }) => {
        const input = { message, email: 'someone@example.com' }
        await bench('buildEmail', () =>
            buildEmail(input, 'site@taraxvoid.net', 'me@taraxvoid.net'),
        ).run()
    })
})
