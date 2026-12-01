# Axiom Atlas

A K–12 math game (Vite, TypeScript, three.js, KaTeX), tested with Vitest and Playwright. Vercel deploys `main` to production at https://k12math-peach.vercel.app.

## Branches, checks and merging

**Rule:** Keep developing on feature branches and running full local + GitHub CI checks. Once GitHub CI passes with 0 failures and the Vercel preview build succeeds, merge the branch into `main` automatically and verify the production deployment. Do this without stopping to ask the user for confirmation, unless the branch has database or save-format breaking changes (see the exception below).

1. **Branch.** Work on a feature branch cut from `main`. Don't commit to `main` directly.
2. **Run the full local checks on Node 24.**
   - `npm run ci`: type check, QA (`RUNS=150`), unit tests and build.
   - The whole Playwright suite at all three sizes: `E2E_PORT=5441 npx playwright test`. Port 5441 stays clear of a running dev server.
3. **GitHub CI.**
   - Push the branch.
   - Every job in `.github/workflows/ci.yml` must succeed, with 0 failed tests. Those jobs are the checks job and the phone, tablet, desktop and widget-sweep end-to-end jobs.
   - A failed, cancelled or skipped job is not a pass.
4. **Vercel preview.** The `Vercel` status on the branch's head commit must be `success`:
   `gh api 'repos/{owner}/{repo}/commits/<sha>/status' --jq '.statuses[] | select(.context=="Vercel") | .state'`
5. **Merge without asking**, once steps 2–4 have passed.
   - Merge exactly what was tested. If `main` has moved since the branch was cut, merge `main` into the branch first and let the checks pass again.
   - Don't push `main` while CI is still running on `main`. The workflow keeps one run per branch, so a new push cancels the older run, and that commit never gets a result.
   - Run `git merge --no-ff -F <message file>`, then `git push origin main`. Merges don't accept `-F -`.
6. **Verify production.**
   - The merge commit's `Vercel` status turns `success` once its production deployment is ready. https://k12math-peach.vercel.app must then serve it.
   - Check the change on the live site in a fresh browser. Production builds have no dev hooks (`window.__axiom*`). To set up a learner, write a save to `localStorage` under `axiom-atlas-save-v1`, which is moved into the book on load, or use a save code.
   - Wait for CI on `main` to pass, then delete the branch locally and on `origin`.
7. **Report** the tested commit, the merge commit, the Vercel deployment and the result of each check.

If a check fails, fix it on the branch and run the checks again. Never merge a failing branch. If the production check fails, tell the user straight away.

### Exception: database and save-format breaking changes

Some branches could break progress people already have. For those, stop once the checks pass and ask before merging. Progress lives in three places:

- the browser, under the `localStorage` keys in `src/core/storage.ts`;
- the player's Claude account, under `data/users/<id>/…`, when the game runs as a claude.ai artifact;
- save codes people have copied.

Breaking changes include:

- bumping the save version (`v` in `src/core/save.ts`), `BOOK_VERSION` (`src/core/book.ts`) or `CODE_FORMAT` (`src/core/savecode.ts`);
- renaming or removing a stored field, a storage key or an account document;
- changing `migrate()`, the merge rules in `src/core/book.ts` or the save-code reader so that existing saves or codes lose data, are refused or are read differently.

Adding an optional field is not breaking when `migrate()` fills it with a default and merging keeps it, as with `atlasTour`.

When unsure, treat the change as breaking and ask. Say what changes for existing saves.
