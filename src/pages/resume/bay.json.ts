import type { APIRoute } from 'astro'
import { bayResume } from '../../data/resume-bay'

export const prerender = true

const body = `${JSON.stringify(bayResume, null, 2)}\n`
const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
}

// The vendored Bay Area resume, served as /resume/bay.json.
export const GET: APIRoute = () => new Response(body, { headers })
