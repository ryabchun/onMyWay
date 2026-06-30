# Contributing

## Commits

Conventional Commits, enforced by commitlint through a git hook.

Format: `type(scope): subject`

- type: feat, fix, docs, chore, refactor, test, ci, build, perf, style
- scope (optional): web, api, contract, infra, ci
- subject: imperative, lowercase, no trailing period, English, max 72 chars

Do not add body footers, Co-authored-by, or generated-by signatures.

Examples:

- feat(web): add bottom tab navigation
- fix(api): correct vehicle route filter
- ci: add web pipeline

## Branches

GitHub Flow:

- main is always green and deployable. Use pull requests, no direct pushes once protected.
- One branch per task: `type/short-desc` (for example feat/map-line-filter).
- Squash-merge into main and delete the branch. Pull main before opening a pull request.

## Setup

- `npm install` installs workspaces and git hooks
- `npm run -w apps/web dev` starts the web app
