---
name: create-pull-request
description: Open a GitHub pull request from the current branch to develop, with a title and description generated from the changes. Use when the user asks to create or open a PR after making changes. fix/ branches get a bug-fix description, feat/ branches a feature description. If gh is not logged in, ask whether to log in or only print the generated text.
---

# Create pull request

Open a pull request from the current branch to `develop`, with a generated title and description.

Never commit, amend or stash. Work only with what is already committed on the branch.

## 1. Check the branch

```bash
git branch --show-current
git status --short
git fetch origin develop
git log --oneline origin/develop..HEAD
```

- If the current branch is `develop` or `master`, stop: PRs must come from a working branch (see the README).
- If there are no commits ahead of `origin/develop`, stop: there is nothing to propose.
- If `git status` shows uncommitted changes, warn the user that they will **not** be in the PR, and ask whether to continue or stop so they can commit first.
- Find the type from the branch prefix:
  - `fix/...` → **fix**
  - `feat/...` → **feat**
  - Anything else: ask the user whether the change is a fix or a feature.

## 2. Understand the change

Read what the branch changes compared to `develop`:

```bash
git log --format='%s%n%b' origin/develop..HEAD
git diff --stat origin/develop...HEAD
git diff origin/develop...HEAD
```

For a large diff, start from `--stat` and read the relevant files. Base the text on the actual code, not only on the commit messages. Don't make up anything you can't see in the diff, such as the cause of a bug. If something is unclear, ask the user.

## 3. Generate title and description

Write in English.

**Title**: Conventional Commits, as in the repo history, under 72 characters:

```text
<type>(<scope>): <what changes, imperative, lowercase>
```

- `type`: `fix` or `feat`, from step 1.
- `scope`: the area touched: `mobile`, `server`, `shared`, `links`, `docs`, or a module such as `auth` or `budgets`. Use `general` when it spans several areas.
- Example: `fix(server): change redirect links to galfiery.github.io/fleexo`

**Description for `fix/`**:

```markdown
## Bug

<What was wrong: the observed behavior, when it happened, who was affected.>

## Cause

<Why it happened, as far as the code shows.>

## Fix

<How it was fixed, with the main files involved.>

## How to test

- [ ] <steps to verify the fix>
```

**Description for `feat/`**:

```markdown
## Feature

<What the feature does and why it is useful to users.>

## Changes

- <main changes, grouped by package: mobile, server, shared, ...>

## How to test

- [ ] <steps to try the feature>
```

For both types:

- Add a `## Notes` section only when it applies: a database migration (remember the TypeORM entity and the `utf8mb4_0900_ai_ci` collation), new environment variables, breaking API changes between app and server, or docs in `docs/architecture/` to update.
- Never write a bare `@name` (it notifies GitHub users). Put code and placeholders in backticks.
- End the description with:

## 4. Check GitHub login

```bash
gh auth status
```

- **Logged in**: go to step 5.
- **Not logged in, or `gh` missing**: ask the user to choose (with `AskUserQuestion` when available):
  1. **Log in and open the PR**: login is interactive, so ask the user to run `! gh auth login` in the prompt. Then run `gh auth status` again and continue to step 5.
  2. **Don't log in**: print the title and description in two fenced code blocks, ready to paste on GitHub, and stop. Don't push and don't open anything.

## 5. Open the pull request

1. Check that there is no open PR for the branch already:

   ```bash
   gh pr view --json url,state
   ```

   If one is open, give the user its link and ask whether to update its title and description (`gh pr edit`) instead of creating a new one.

2. If the branch has no upstream or has unpushed commits, push it (never force-push):

   ```bash
   git push -u origin HEAD
   ```

3. Create the PR. Pass the body through a file in the scratchpad or temp folder, so the Markdown is not mangled by the shell:

   ```bash
   gh pr create --base develop --head "$(git branch --show-current)" --title "<title>" --body-file <file>
   ```

4. Give the user the PR link. Don't merge it, request reviews or add labels unless asked.
