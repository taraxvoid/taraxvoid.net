import { describe, test } from 'vitest'
import resumeJson from '../src/data/resume.json'
import * as resumeParse from '../src/lib/resume-parse'

// Local references: calls through an import go through a module getter,
// which would be part of the measurement.
const { parseResume } = resumeParse
const data = resumeJson

// The vendored resume is validated on load and served as /resume.json.
const text = JSON.stringify(data)

describe('resume', () => {
    test('parseResume', async ({ bench }) => {
        await bench('parseResume', () => parseResume(data)).run()
    })

    test('resume.json round trip', async ({ bench }) => {
        await bench('parse and serialize resume.json', () =>
            JSON.stringify(parseResume(JSON.parse(text)), null, 2),
        ).run()
    })
})
