---
description: Restrict AI agents to read-only Git commands unless the user explicitly commands a write or state-changing Git operation.
---

# Git Safety Rules (Read-Only Default)

## 1. Read-Only Access Only
By default, AI agents may **only** run read-only Git commands to inspect repository state and history:
- `git status`
- `git diff` (including `--staged`, `--stat`, or ref comparisons)
- `git log`
- `git show`
- `git branch` (listing only: `git branch`, `git branch -a`, `git branch --show-current`)
- `git remote -v`
- `git rev-parse`

## 2. Forbidden Without Explicit User Command
Agents MUST NOT run any Git command that stages, commits, modifies files, changes branches, rewrites history, updates config, or interacts with remotes unless the user explicitly asks for that specific operation:
- **Staging / Committing:** `git add`, `git commit`, `git commit --amend`
- **Working Tree / Branch Changes:** `git checkout`, `git switch`, `git restore`, `git reset`, `git clean`, `git rm`, `git mv`, `git stash`
- **History / Branch Management:** `git merge`, `git rebase`, `git cherry-pick`, `git revert`, `git branch -d/-D/-m`, `git tag`
- **Remote / Config Operations:** `git push`, `git pull`, `git fetch`, `git remote add/set-url/remove`, `git config`, `git init`, `git clone`

## 3. Behavior After Completing Tasks
- Never auto-stage or auto-commit after completing a phase or fix.
- Summarize the modified files and wait for the user to explicitly command any Git write operation.
