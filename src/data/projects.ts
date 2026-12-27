export interface Project {
    group: 'open-source' | 'professional'
    title: string
    description: string
    href?: string
    linkLabel?: string
    repo?: string
    closedSource?: boolean
    annotation?: string
}

export const projects: Project[] = [
    {
        group: 'professional',
        title: 'RavenFlight',
        description:
            'Accessibility for humans and agents: tests how customers, and the AI agents acting for them, reach and use a business, then ranks the fixes. TypeScript on Cloudflare, with sandboxed model calls and cost telemetry.',
        closedSource: true,
        href: 'https://ravenflight.io',
        linkLabel: 'Website',
    },
    {
        group: 'open-source',
        title: 'Voidflow',
        description:
            'Open-source CI/CD workflows with security, accessibility, performance and license gating.',
        annotation: 'ergonomic!',
        repo: 'https://github.com/taraxvoid/voidflow',
    },
    {
        group: 'open-source',
        title: 'Rookery',
        description:
            'Coding agents in capability tiers with guardrails enforced as code: sandboxed read-only agents, a safe-git allowlist and per-tier spend limits.',
        repo: 'https://github.com/taraxvoid/rookery',
        annotation: 'AI birds!',
    },
    {
        group: 'open-source',
        title: 'Voidsite',
        description:
            'Business site starter on Astro, Emdash and Cloudflare Workers, with accessibility tests, consent handling and per-PR previews built in.',
        annotation: 'this site runs on it',
        repo: 'https://github.com/taraxvoid/voidsite',
    },
    {
        group: 'open-source',
        title: '18xx.games',
        description:
            'Online play for the 18xx railroad board games, in Ruby. Engine and rules fixes across about 46 game titles, plus UI changes.',
        href: 'https://18xx.games',
        linkLabel: 'Website',
        annotation: '321 commits, top 15 contributor',
        repo: 'https://github.com/tobymao/18xx',
    },
    {
        group: 'open-source',
        title: 'QueerOmaha.net',
        description:
            "Community-driven noncommercial resource for Omaha's queer community.",
        href: 'https://queeromaha.net',
        linkLabel: 'Website',
        annotation: 'here and queer',
        repo: 'https://github.com/queeromaha/queeromaha.net',
    },
    {
        group: 'open-source',
        title: 'SoundryOmaha.org',
        description:
            'Omaha experimental music collective run by Stacey Barelos.',
        href: 'https://soundryomaha.org',
        linkLabel: 'Website',
        annotation: 'amped up',
        repo: 'https://github.com/taraxvoid/soundry',
    },
    {
        group: 'open-source',
        title: 'SynthOmaha.net',
        description: "Omaha's Electronic Music Meetup",
        href: 'https://synthomaha.net',
        linkLabel: 'Website',
        annotation: 'wired in',
        repo: 'https://github.com/taraxvoid/synthomaha',
    },
    {
        group: 'open-source',
        title: '18xx.games',
        description:
            'Online play for the 18xx railroad board games, in Ruby. Engine and rules fixes across about 46 game titles, plus UI changes.',
        href: 'https://18xx.games',
        linkLabel: 'Website',
        annotation: 'Train magnate simulator!',
        repo: 'https://github.com/tobymao/18xx',
    },
]
