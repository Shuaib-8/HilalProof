---
title: Render auto-deploy never fired for this repository, so CI starts deploys
date: 2026-12-13
category: integration-issues
module: deployment
problem_type: integration_issue
component: infrastructure
symptoms:
  - Merges to main produced no Render deploy, with the trigger set to "after checks pass" and to "on commit"
  - The Blueprint's last sync stayed at the time the service was created, although render.yaml changed on main
  - "Every deploy in Render's list had the trigger Manual, API or Blueprint sync, never a commit"
  - The CI deploy job failed in three seconds with "The RENDER_DEPLOY_HOOK_URL secret is not set"
root_cause: incomplete_setup
resolution_type: workflow_improvement
severity: medium
retire_when: Render starts a deploy by itself for a commit to main. Check by setting Auto-Deploy to On Commit in the Render dashboard, merging a change, and looking for a deploy whose trigger is a new commit. Then remove the deploy job in .github/workflows/ci.yml in the same change, or each merge deploys twice.
tags: [render, deploy, github-actions, deploy-hook, secrets]
---

# Render auto-deploy never fired for this repository, so CI starts deploys

## Problem

After the service was created from `render.yaml`, no merge to `main` reached the live site
unless someone started a deploy by hand. Four merges in a row needed a manual or API deploy.

## Symptoms

- No new entry in Render's deploy list minutes after a merge, with `autoDeployTrigger` set to
  `checksPass` and later to `commit`.
- The Blueprint reported auto-sync on and status "in sync", with a last-sync time that never
  moved after creation.
- Render's service settings read correctly throughout.

## What Didn't Work

- **Blaming stuck checks.** With `checksPass`, the check suites from the Claude, Codecov and
  Cursor GitHub apps were `queued` for ever on every `main` commit, while GitHub Actions
  passed. That looked like the cause. Switching to `commit` removed any dependence on checks,
  and still nothing deployed, so it was at most part of the story.
- **Concluding from a docs-only merge.** "Nothing deployed because no code changed" is not how
  the `commit` trigger works: it deploys on every commit to the branch unless a build filter
  is set, and this service has none.
- **Reading "Deployed, by you" as automatic.** A deploy started through Render's API under the
  owner's account shows the owner as the person. The **Trigger** column is what tells them
  apart.
- **Setting the secret from a command with no prompt.** `gh secret set NAME` run where it
  cannot ask for the value stored an empty secret and printed nothing. `gh secret list`
  showed the secret as present either way.

## Solution

Deploys are started from GitHub, not by Render watching the repository. The `deploy` job in
`.github/workflows/ci.yml` runs on a push to `main` after the `backend`, `frontend` and
`contract` jobs pass, and calls the service's deploy hook for the tested commit:

```yaml
deploy:
  if: github.event_name == 'push' && github.ref == 'refs/heads/main'
  needs: [backend, frontend, contract]
  steps:
    - env:
        RENDER_DEPLOY_HOOK_URL: ${{ secrets.RENDER_DEPLOY_HOOK_URL }}
      run: |
        curl --fail --silent --show-error --max-time 30 --output /dev/null \
          "$RENDER_DEPLOY_HOOK_URL&ref=$GITHUB_SHA"
```

`render.yaml` sets `autoDeployTrigger: "off"` so a merge cannot deploy twice. The value is
quoted because YAML reads a bare `off` as false.

The hook's address is in Render under the service's Settings, in the Deploy Hook section. It
is stored as the repository secret `RENDER_DEPLOY_HOOK_URL`. Set it from a real terminal,
where `gh secret set RENDER_DEPLOY_HOOK_URL` prompts for the value, or on the GitHub website.

A failed `deploy` job can be re-run by itself once the secret is fixed
(`gh run rerun <run-id> --failed`). The re-run reads the secret's new value, so no new merge
is needed.

## Why This Works

The cause of the missing deploys was never found. Everything that could be read from
Render's API was correct, which leaves the link by which GitHub tells Render about commits,
and that could not be inspected from the repository or from Render's API. The deploy hook
does not use that link: GitHub makes one outgoing request, and Render deploys the commit it
is given. It also restores the behaviour first asked for, which is to deploy only after the
checks pass.

## Prevention

- After a merge to `main`, confirm the deploy before calling a change live: the `deploy` job
  passed, and Render's list shows that commit with the trigger "Deploy Hook".
- Read the Trigger column, not the "by" name, to tell an automatic deploy from a manual one.
- After setting a secret without typing it at a prompt, prove it holds a value by running the
  job that uses it. The `deploy` job fails with a message naming the secret when it is empty.
- Test a deploy path with a merge that changes no app code. The site is rebuilt identical, so
  a failure costs nothing.

## Related Issues

- Pull requests 6 and 8 in this repository changed the trigger and then added the `deploy` job.
