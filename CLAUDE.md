# MyCollections - Claude Code Instructions

## Project

MyCollections is a personal collection management application with a plugin architecture.

- **Organization**: Solve4It (solve4it.com)
- **Repo**: solve4it/mycollections
- **License**: Apache 2.0
- **Plan**: The GitHub project board is the source of truth — issues are the plan items, in order, with live status. There is no separate plan file.
- **Project board**: https://github.com/orgs/solve4it/projects/1

## Bot Workflow (CRITICAL)

All commits and PRs MUST be made as the `solve4it-bot[bot]` GitHub App. The repo owner (`shusak`) reviews and approves PRs.

### Git config for every branch

```bash
git config user.name "solve4it-bot[bot]"
git config user.email "3274849+solve4it-bot[bot]@users.noreply.github.com"
git config commit.gpgsign false
```

### Get a bot token (expires after 1 hour, regenerate as needed)

```bash
BOT_TOKEN=$(~/.config/solve4it/get-bot-token.sh)
```

### Push using bot token

```bash
git push "https://x-access-token:${BOT_TOKEN}@github.com/solve4it/mycollections.git" <branch-name>
```

### Create PR using bot token

```bash
curl -s -X POST \
  -H "Authorization: token $BOT_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/solve4it/mycollections/pulls" \
  -d '{"title":"<title>","body":"<body>","head":"<branch>","base":"main"}'
```

### Stacked PRs (an issue split into several PRs)

When one issue needs more than one PR, stack them with GitHub stacked PRs. Don't open each PR only after the previous one merges (#442). Install once: `gh extension install github/gh-stack`.

1. **Branch each layer off the one below**: `feat/issue-<n>-<layer>` from the previous layer's branch. Push each one with the bot token as above.
2. **Create each PR with the curl recipe above**, with `"base"` set to the head branch of the layer below. The bottom PR's base is `main`.
3. **Link them as the bot**: `GH_TOKEN=$BOT_TOKEN gh stack link <pr> <pr> ...`, PR numbers bottom to top, re-listing every open layer when one is added. Passing numbers rather than branch names means nothing is pushed.
4. **Only the top PR says `Closes #<n>`.** The others say `Part of #<n>`, and each says which PR it is stacked on.
5. **After a lower layer merges**, GitHub points the next linked PR at `main` and rebases it onto the squash commit by itself (seen with #450). Check it with `gh pr view <n> --json baseRefName,commits`. Only if the branch still carries the merged layer's original commits (a PR that was never linked into the stack, like #440), rebase it by hand:
   - `git fetch && git rebase --onto origin/main <old tip of the merged layer> <branch>`;
   - rerun the gate;
   - `git push --force-with-lease=<branch>:<old sha> …`;
   - correct the PR body's "stacked on" line.
6. **Land the rest of a stack with `gh stack merge <top PR> --yes`**, run as the owner (not the bot) when the owner asks. `gh pr merge` refuses a PR that belongs to a stack (`Auto-merge is not supported for stacked pull requests`). `gh stack merge` adds every remaining layer up to the named PR to the merge queue as one all-or-nothing unit (#454). The queue sets the merge method, so `--squash` is ignored.

Rules that apply throughout:

- **Use `gh stack` for `link` (as the bot) and `merge` (as the owner) only.** Never `gh stack submit`/`push`, or `gh pr create`: they act as `shusak`, not the bot.
- **Before targeting a layer's branch, check it is still open.** The owner may merge lower layers while the next one is being built. A merged layer's branch is deleted, and a PR against it fails with `base: invalid`.

## Issue Workflow

Every piece of work follows this process:

1. Verify a GitHub issue exists on the project board
2. Move the issue to `In Progress` on the project board
3. Create a feature branch: `<type>/issue-<number>-<short-description>`
4. Configure git for bot (see above)
5. All commits reference the issue number (e.g., `feat: add collection CRUD #42`)
6. Push and create PR as bot (see above). PR body must include `Closes #<number>`
7. Reply to any PR review comments explaining fixes or answering questions
8. After merge, move issue to `Done` on the project board and close it

### Project board IDs

- Project ID: `PVT_kwDOEDb4es4BTKDH`
- Status field ID: `PVTSSF_lADOEDb4es4BTKDHzhAer4Y`
- Status options: Todo=`f75ad846`, In Progress=`47fc9ee4`, Done=`98236657`

### Moving an issue on the board

```bash
ITEM_ID=$(gh project item-list 1 --owner solve4it --limit 100 --format json | jq -r '.items[] | select(.content.number == <ISSUE_NUM>) | .id')
gh project item-edit --project-id PVT_kwDOEDb4es4BTKDH --id "$ITEM_ID" --field-id PVTSSF_lADOEDb4es4BTKDHzhAer4Y --single-select-option-id <STATUS_OPTION_ID>
```

## Conventions

- **Commits**: Conventional format — `feat:`, `fix:`, `chore:`, `refactor:`, `test:`, `docs:`. Commit early and often — capture work at every logical boundary (e.g., after config, after tests, after implementation), not just at the end.
- **Branches**: `<type>/issue-<number>-<short-description>`
- **PRs**: One feature per PR, squash merged through the merge queue (CI must keep its `merge_group` trigger, or queued PRs never get their required checks), must link to an issue, add labels. Keep PRs as small as possible — split into multiple PRs if an issue touches too many files.
- **PR Labels**: Include relevant type, area, phase, and `AI-assisted` labels
- **Testing**: TDD — write failing tests first, then implementation. Assert the actual displayed/returned values with discriminating fixtures, not just element presence — see "Assert behavior, not presence" in CONTRIBUTING.md.
- **Accessibility**: UI changes must keep `pnpm test:e2e` green — the Playwright + axe sweep over every route, at two viewports and both color schemes. It is intentionally outside `pnpm check` (it needs a browser); run it separately. A new route or a new interactive state gets a scan in `apps/web/e2e/a11y.spec.ts`, and a new or renamed interactive control gets its stop in the tab sequences in `apps/web/e2e/keyboard.spec.ts` — those expectations are each stop's ARIA role and accessible name, so a rename is a deliberate edit there. A component that can render more than once takes its DOM ids from `useId()`, never a literal or an array index — see "Ids belong to the instance" in DEVELOPMENT.md. A control that is unavailable mid-mutation says so with `aria-disabled` plus a handler that refuses, never `disabled` (which drops focus to `<body>`), and an action that removes the control holding focus names where focus goes through `useFocusHandoff()`. When the removal lands after the request, it also passes `{ removing: event.currentTarget }`, because a press that never focused the control leaves focus on `<body>`. A row's mutation whose follow-up belongs to the page (the undo toast, a focus handoff) chains it as `mutateAsync(...).then(pageCallback, ignoreRejection)`, never as a `mutate`-level `onSuccess`, which is dropped once the row unmounts. Escape closes a transient surface (a confirmation, the undo toast) and goes where its Cancel or Dismiss goes, and anything fixed over the page keeps focused controls clear of it through `useOverlayClearance()`. See "Focus has to survive the action" in DEVELOPMENT.md. A new screen that needs the token is a child of `authenticatedRoute` (`routes/_authenticated.tsx`, the one token guard) — never a `beforeLoad` of its own; only `/setup` (`staticData: { bare: true }`, no nav or skip link, but it keeps the footer) and the 404 sit outside it, and `routeTree.test.ts` pins that list. A new route also declares `staticData: { titleKey }` so it is named and announced — plus `dynamicTitle: true`, and a `usePageTitle` call in the screen, when the page's real name only arrives with its data — and no new live region is mounted with its text already inside: hidden messages go through the shell's announcer, a message that must be visible or carries a control (the undo toast, the completion celebration, the import's result, the emptied trash) gets a class-named region of its own that is rendered unconditionally and filled afterwards, a notice that can never change is not a live region at all — all of which is about `aria-live`; a `role="alert"` is announced when it is inserted, so a failure surface renders with its message already inside it — see "Page titles and route announcements" and "Live regions the announcer cannot carry" in DEVELOPMENT.md. One-time setup: `pnpm --filter @mycollections/web exec playwright install chromium`.
- **Dependencies**: Always use the latest stable version; run `depscore` before introducing any new dependency
- **Docs in every PR**: README, CONTRIBUTING, DEVELOPMENT, CLAUDE.md, and any package/feature docs affected by the change must be updated in the same PR. Docs are part of the Definition of Done, never a follow-up. If a change has no doc impact, state that explicitly in the PR body.
- **Linting**: Biome (spaces, indent 2, line width 120, built-in a11y rules — no ESLint needed). `pnpm lint` is
  `biome check .`, so it reports formatting too. `CHANGELOG.md` is excluded from the formatter in `biome.json` —
  release-please owns that file and writes `*` bullets where Biome wants `-`; never reformat it by hand.
- **Spell check**: cSpell. `CHANGELOG.md` is excluded too (`ignorePaths` in `cspell.json`): release-please copies
  commit subjects into it, and commit messages are never spell-checked, so a word that passed on its own PR would fail
  the release PR instead (#456). Spell your commit subjects as carefully as your code; American spelling.
- **Node**: Version pinned in `.nvmrc`, use fnm

## Project skill

`.claude/skills/working-on-mycollections/SKILL.md` teaches the working method for this repo —
the task loop, runtime-verification discipline, known pitfalls, and output structure. Invoke it
at the start of any coding, review, or fix task. This file holds the mechanics (bot config,
tokens, board IDs); the skill holds the judgment. Keep both current together.

## Keeping this file current

Update CLAUDE.md whenever conventions, workflows, or project practices change. This file is the source of truth for all Claude Code sessions — if it's stale, new sessions will follow outdated instructions.

## When plan changes

If items are added to or removed from the plan, create or close the corresponding GitHub issues to keep the project board in sync.
