**TL;DR:** voidflow keeps CI, GitHub settings and deploy credentials as code in each repo, with a plan, an apply and a drift check. Each deploy token can edit one Cloudflare Worker. In December that broke a deploy, because the site's framework wanted a new KV namespace and the token couldn't create one. The fix was four lines of config and a new check. The token's scope didn't change.

## The problem

I maintain several small sites. Each one needs the same things: tests on every pull request, a protected `main`, secret scanning, a preview deploy and a production deploy. Set up by hand, they drift. One repo gets a stricter ruleset, another keeps an old deploy token, and nobody notices until something breaks.

Coding agents made this more pressing. As of December 27, 2026, voidflow had 445 merged pull requests. Bots like Renovate opened 111 of them, and 236 of the other 334 credit a coding agent. An agent that can open a pull request can edit any file in the repo, workflows included. What a pull request job can reach has to be settled somewhere the pull request can't edit.

## The approach

Each repo has one config file. This is a whole one for a site:

```ts
export default {
    kind: 'site',
    rulesets: { environments: { prod: ['main'] } },
    cloudflare: {
        account: '<account id>',
        envs: [{ env: 'prod' }, { env: 'preview', zones: [] }],
    },
}
```

It covers branch rulesets, repo settings and deploy tokens, and they share the same verbs:

- `voidflow plan` shows what would change and writes nothing.
- `voidflow apply` shows the plan, asks, then makes GitHub or Cloudflare match the file.
- `voidflow check` exits 1 on drift, and 2 if it couldn't read something. A scheduled job runs it and keeps one issue open while they differ.

A change to the file goes through a pull request like any other code. CI validates it and prints the plan. A person applies it after the merge.

## Who holds which credential

This is the setup voidflow recommends:

![Five places a credential can live. The maintainer's laptop holds the admin token, which creates and rotates the other tokens and never goes into CI. The deploy job, on main only, holds a token for one Worker and its routes. The preview job, on pull request branches, holds a token for a separate preview Worker. The drift check holds a read-only token. The validate job, on every pull request, holds no token. No token in CI can create a KV namespace or a D1 database.](/diagrams/voidflow-credentials.svg)

The admin token can create other tokens, so voidflow refuses to use it in CI. On a laptop, a local proxy can add the token to requests bound for Cloudflare, so voidflow and its dependencies only see a placeholder.

The production token lives in a GitHub environment that only accepts `main`. An `if:` in the workflow wouldn't be enough, because a pull request can edit the workflow. It can't edit the environment's branch policy.

No deploy token can write to KV or D1. Cloudflare grants those permissions for the whole account, so a token that could migrate one site's database could also write to every other database in the account. voidflow had an option for that and I [removed it](https://github.com/taraxvoid/voidflow/pull/529).

## The deploy that failed

On December 27 (UTC) I moved this site to a new Worker, and the production deploy failed twice in a row with the same error:

```
The following bindings need to be provisioned:
env.SESSION         KV Namespace

[ERROR] A request to the Cloudflare API
(/accounts/<id>/storage/kv/namespaces) failed.
  Authentication error [code: 10000]
```

The checks that ran first had passed. The token was active, the Worker had its required secrets, and `voidflow plan tokens` said `in sync`.

The site never declared a `SESSION` binding. Astro's Cloudflare adapter adds one at build time, with no namespace id. Wrangler sees a binding without an id and tries to create the namespace. The token isn't allowed to, and the error reads like a bad token.

Giving the token KV access would have fixed it, and CI could then write to every namespace in the account. Declaring the binding with an id fixed it too:

```json
{
    "binding": "SESSION",
    "id": "<namespace id>"
}
```

The next deploy went out. That fixed one site, and the next new Astro site would still hit the same error. voidflow was reading `wrangler.jsonc`, where `SESSION` never appeared, and it only looked for missing ids on D1.

So the deploy action [now reads the built config](https://github.com/taraxvoid/voidflow/pull/646), the one Wrangler actually deploys. It stops before the deploy with the name of the binding and what to do about it. It only fails when the deploy would: a binding the live Worker already has is inherited, and a token that is allowed to create the resource still can. It shipped the same day in v1.21.0. The [original issue](https://github.com/taraxvoid/voidflow/issues/643) has the full trail.

## What I cut

voidflow has an agent called deps-review that reviews dependency updates, with a script that flags risky changes. In repos that lock their GitHub Actions the way voidflow recommends, the script [flagged every voidflow update](https://github.com/taraxvoid/voidflow/issues/579), so the check was red whatever the agent concluded.

I could have fixed the false positives. But other tools already cover dependency review well enough, and keeping a second set of signals up to date wasn't worth it. It's [deprecated](https://github.com/taraxvoid/voidflow/issues/602) and goes away in the next major version. The docs now point to a delay on new releases, a package scanner, and a person or third-party tool doing the review.

## Limits

- It's for TypeScript repos on GitHub. The deploy half only knows Cloudflare Workers.
- Cloudflare has no preview-only permission. A preview token is only kept away from production if previews run on a separate Worker, and you have to set that up yourself.
- Some GitHub settings have no API. voidflow prints those as manual steps.
- The drift check can only compare what its token can read. It says when it skipped something, so read the output as well as the exit code.
- The config file is still marked experimental and can change in a minor version.

The code is at [taraxvoid/voidflow](https://github.com/taraxvoid/voidflow). To see what it would do to a repo without changing anything, run this inside one:

```sh
npx @taraxvoid/voidflow init --kind site
```
