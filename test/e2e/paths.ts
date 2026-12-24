import { siteConfig } from '../../src/site.config'

// Every public page; add new ones as they are created. Optional pages join
// when site.config.ts turns them on.
export const publicPaths = ({
    contact = false,
    subProcessors = false,
}: {
    contact?: boolean
    subProcessors?: boolean
} = {}) => [
    '/',
    '/privacy',
    '/terms',
    '/accessibility',
    // Site-specific pages (#32).
    '/resume',
    '/resume/bay',
    '/status',
    ...(subProcessors ? ['/sub-processors'] : []),
    ...(contact ? ['/contact'] : []),
]

export const paths = publicPaths({
    contact: siteConfig.contact.enabled,
    subProcessors: siteConfig.legal.subProcessorsPage,
})
