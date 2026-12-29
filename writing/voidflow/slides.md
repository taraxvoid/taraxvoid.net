---
marp: true
theme: taraxvoid
paginate: true
title: The token was right
author: Tara
description: Least privilege for repos where coding agents open the pull requests
---

<!-- _paginate: false -->

# The token was right

Least privilege for repos where coding agents open the pull requests

Tara, taraxvoid.com

<!--
Timed for 20 minutes. For a 10 minute slot, skip the slides whose notes start with CUT.

A production deploy failed in December because a token was too narrow to do what my framework asked. This talk is about why I left the token alone.
-->

---

## Who opens the pull requests

voidflow, my shared CI and deploy tooling, as of December 27, 2026:

| Merged pull requests | |
|---|---|
| All | **445** |
| Opened by bots (Renovate and friends) | **111** |
| Everything else | **334** |
| Of those, credit a coding agent | **236** |

<!--
1 min. Counted from the PR bodies: a "Generated with" line or a co-author trailer. It misses any PR where the agent wasn't credited, so 236 is a floor.

voidflow is public, so anyone can recount this.
-->

---

## What an agent can edit

Every file in the repo, including:

- the workflow that runs its own pull request
- the `if:` that says "only on main"
- the config that says what a token may do

So the limits have to live where a pull request can't edit them.

<!--
2 min. This holds for any contributor who can push a branch. Agents make it come up daily.

An `if: github.ref == 'refs/heads/main'` in the YAML is a convenience. The PR can delete it, and the PR's version of the workflow is the one that runs.
-->

---

## One file per repo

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

Reviewed in a pull request. Applied by a person, after the merge.

<!--
1 min 30. Several small sites, one maintainer. Set up by hand, they drift.

An agent can propose a change to this file. Merging it changes nothing on GitHub or Cloudflare until I run apply.
-->

---

## Plan, apply, check

```sh
voidflow plan tokens     # what would change, read-only
voidflow apply tokens    # show the plan, ask, then write
voidflow check           # exit 1 on drift, 2 if it couldn't read
```

A scheduled job runs `check` and keeps one issue open while GitHub differs from the file.

<!--
CUT for 10 min.
1 min. The separate exit code for "couldn't read" is there so a check that never finished can't pass for a clean one, or for drift.
-->

---

<!-- _paginate: false -->

![bg right:50% contain](../../public/diagrams/voidflow-credentials.svg)

## Which job holds what

The prod token sits in a GitHub environment that only accepts `main`.

A pull request can edit the workflow. It can't edit the environment.

<!--
2 min 30. Walk it top to bottom.

Laptop: the admin token can create tokens. voidflow refuses it in CI. Locally a proxy can add it to requests, so voidflow and its dependencies only see a placeholder.
Deploy: one Worker and its routes, 90 day expiry.
Preview: a separate Worker. Cloudflare has no preview-only permission, so a preview token on the production Worker could deploy production.
Drift: read-only.
Validate: runs the PR's own code, so it gets no Cloudflare token.

Point at the red box. It's the next slide.
-->

---

## So the deploy failed

```
The following bindings need to be provisioned:
env.SESSION         KV Namespace

[ERROR] A request to the Cloudflare API
(/accounts/<id>/storage/kv/namespaces) failed.
  Authentication error [code: 10000]
```

Two production deploys in a row, same error.

<!--
1 min 30. December 27 UTC, moving my own site to a new Worker. Give people time to read it.

Ask the room what they'd check first.
-->

---

## What had already passed

- The token is active
- The Worker has its required secrets
- `voidflow plan tokens` says `in sync`

I never declared a `SESSION` binding. **The framework added it during the build.**

<!--
2 min. Astro's Cloudflare adapter adds a KV binding called SESSION, with no namespace id. Wrangler sees no id and tries to create the namespace. The token can't.

My plan read wrangler.jsonc. The deploy used the config the build wrote. "In sync" was true of a file that wasn't the one being deployed.
-->

---

## Two ways to make it green

| Widen the token | Pin the binding |
|---|---|
| One permission | Four lines of config |
| CI can write to every KV namespace in the account | CI can reach what it could before |

<!--
2 min. Cloudflare grants KV write for the whole account, not per namespace. D1 is the same. voidflow used to offer D1 on deploy tokens and I removed it for this reason (PR 529).

This is also the choice an agent faces when you say "make the deploy pass". Widening the permission does make it pass, so the agent shouldn't be able to do that by itself.
-->

---

## The fix for one site

```json
"kv_namespaces": [
    {
        "binding": "SESSION",
        "id": "<namespace id>"
    }
]
```

The next new Astro site would still hit it on its first deploy.

<!--
1 min. Merged about six minutes after the first of the two failures, and the next deploy went out.
-->

---

## The fix for all of them

The deploy action now reads **the config the build wrote** and stops first:

```
KV binding SESSION of Worker <name> has no id, so wrangler
would look up or create the resource, and this token has
no KV access. Create it with your own login and set id on
the SESSION binding in the wrangler config
(Astro's Cloudflare adapter adds SESSION when the config
does not declare it).
```

<!--
2 min. Shipped the same day in voidflow v1.21.0, PR 646.

Compare with "Authentication error 10000". This one names the binding, the cause and the next step. A person can act on it, and so can an agent, without touching the token.

It fails only when the deploy would. A binding the live Worker already has is inherited, and a token that may create the resource still can.
-->

---

## What I cut

An agent that reviewed dependency updates, with a script that flagged risky ones.

In repos that lock their actions the way voidflow recommends, the script flagged **every voidflow update**.

Deprecated. Other tools do this well enough.

<!--
CUT for 10 min.
1 min 30. deps-review, issues 579 and 602. The false positives were fixable. Keeping a second set of signals up to date next to third-party tools wasn't worth it.

People learn to ignore a check that is always red.
-->

---

## Limits

- TypeScript repos on GitHub, deploying to Cloudflare Workers
- Previews are only isolated if you give them their own Worker
- Some GitHub settings have no API, so they stay manual
- A check can only compare what its token can read

<!--
CUT for 10 min.
1 min. The approach works on any host. The tool only knows this one.
-->

---

## Try this on Monday

```sh
rg -n 'pull_request|environment:|secrets\.' .github/workflows
gh secret list
```

For each job that runs on a pull request:

1. Which secrets can it read?
2. What can each one reach?
3. Could the pull request change that answer?

<!--
1 min 30. The second command shows repository secrets. Any job on a branch in the repo can read those, whatever the YAML says today.

If the answer to 3 is yes, move the secret into an environment with a branch policy.

AWS, GCP or anything else: same three questions.
-->

---

<!-- _paginate: false -->

# Questions

Write-up: taraxvoid.com/blog/voidflow

Code: github.com/taraxvoid/voidflow

<!--
Likely questions:
- Why not Terraform? A token created by Terraform ends up in its state file in plain text.
- Do agents get the admin token? No. apply runs on my machine, and it asks first.
- Why not OIDC instead of stored tokens? Check Cloudflare's current support before the talk.
-->
