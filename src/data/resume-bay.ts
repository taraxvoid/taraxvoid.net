// The Bay Area variant: src/data/resume-bay.json, public/resume/bay.md and
// public/resume/bay.pdf are copies of taraxvoid/resumes' public/bay/ output,
// vendored the same way as ./resume.ts. Never edit them here.
import { parseResume } from '../lib/resume-parse'
import data from './resume-bay.json'

export const bayResume = parseResume(data)
