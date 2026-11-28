# Publishing Axiom Atlas as a claude.ai artifact

The game is published as a claude.ai artifact (https://claude.ai/artifact/1QFLd6rcrG7Wg9ysyi2uRs, shared as "Anyone with the link").

## Build

```bash
npm run build && npm run artifact
```

Publish `dist/artifact.html` as the page, with every file in `dist/assets/` as a supporting file at `assets/<file name>`. Update the existing artifact (pass its URL) so the link stays the same.

## The capabilities the page must declare

Since milestone 3, progress can be kept in each viewer's own Claude account. The page needs exactly this declaration:

```json
{ "db": {}, "user": {} }
```

- **`user`**: the game calls `user.id()` to get the viewer's opaque id. It asks for no `scopes`, so it never sees a name or an e-mail address. The id is not stored anywhere; it is only the path of the viewer's own documents.
- **`db`**: the game reads and writes only `data/users/<viewer id>/…`. The runtime keeps that subtree private to the viewer, even from the artifact's owner. The default rules are enough: there are no shared documents and no `rules` to declare.
  - `data/users/<id>/book` holds `{ v, active, gone, ids }`: who played last and which explorers were deleted.
  - `data/users/<id>/x-<explorer id>` holds `{ v, id, at, epoch, save }` for one explorer. `save` is the save as JSON text, from a few KB up to about 100 KB for a learner who has played every concept. That is well below the 256 KiB document limit.

On later republishes, leave `capabilities` out to keep this declaration. Passing `{}` clears it. Cloud save then turns off without an error, and progress stays in each browser.

### Who gets cloud save

Under the runtime's default rules, a viewer can write their own subtree only at Contributor level or above.

| Viewer | Where progress is kept | What the page says |
|---|---|---|
| The owner, editors and contributors; members of the owner's organization opening the public link | This browser and their Claude account | "Progress saves on this device and in your Claude account." |
| Signed-in visitors from outside the organization (view level on a public link) | This browser. The account copy is read, but writes are refused | "You can only view this page, so your Claude account can't keep progress here." |
| Signed-out visitors | This browser only | "Progress saves on this device." |

Everyone can move progress between browsers and devices with a save code (Profile → 🔑 Get my save code, then 🔑 Use a save code on the other device).

## scripts/artifact-page.ts

The capabilities are declared when publishing, not in the page, so the page needs no change. `npm run artifact` now prints the declaration as a reminder after it writes `dist/artifact.html`.

## What to check on the live page after publishing

Open the published link, not a local build. The dev-only `window.__axiom` helpers do not exist there.

1. **The declaration took effect.** As the owner, the title screen's footer first says "checking your Claude account…", then "Progress saves on this device and in your Claude account". If it says only "Progress saves on this device", the page was published without `db` and `user`, or the viewer refused a permission prompt. Open the artifact's Permissions menu to check.
2. **Progress reaches the account.** Continue as an explorer (or add a test one), earn a star, and wait about 10 seconds. Writes go up 4 seconds after the last change, at most 20 seconds after the first. A reload alone proves nothing here, because the browser keeps its own copy.
3. **It follows the account.** Open the link in a second browser, or in a private window signed in to the same Claude account. Once the footer stops saying "checking", the title lists the same explorers, with the same stars on their "Continue as …" cards.
4. **Deleting reaches the account.** Delete a test explorer in one browser (✕ on the title card, then confirm), wait a few seconds, and reload the other browser. The explorer is gone there too.
5. **Save codes work in the frame.** Profile → 🔑 Get my save code → 📋 Copy code. The frame may block the clipboard. Then the code is selected and the page says to press Ctrl+C (⌘C on a Mac), and that works too. In another browser, choose 🔑 I have a save code (or 🔑 Use a save code) on the title screen and paste. Check the preview, then confirm.
6. **Without account storage.** In a private window that is not signed in, the footer says "Progress saves on this device", the game plays normally, and the browser console shows no errors.
7. **Nothing waits for the account.** On every load the title screen appears and "Continue as …" works at once, before the account answers.

The `ArtifactData` tool cannot list a viewer's documents without their opaque id, which the page never shows, so these checks go through the page itself.

## Vercel

The game is also deployed on Vercel at https://k12math-peach.vercel.app, built from the GitHub repository https://github.com/mkey1588-glitch/k12math (Vercel project `k12math`).

- Every push to `main` deploys to production. Pushes to other branches get preview deployments.
- `vercel.json` pins the build: `npm run build` (the type check, then the Vite build) into `dist/`. The content-hashed files in `assets/` are cached for a year as immutable. `index.html` is not cached, so players get a new deployment on their next visit.
- Vercel has no claude.ai runtime, so account saves are off there. The title screen says "Progress saves on this device", and progress stays in each browser. Save codes still move progress between devices, and between the Vercel site and the artifact.
- To deploy by hand, use a clean clone, not a checkout with `.claude/worktrees/` inside it. Run `npx vercel link --project k12math` once, then `npx vercel deploy --prod`.
