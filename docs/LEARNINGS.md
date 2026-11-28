# Learnings

Shared memory across agent sessions. Every PR adds to this file (see `CLAUDE.md`, "Self-learning process").

- **Add** a new entry when you hit a mistake, issue, difficulty, or find an efficiency.

- **Tally** is the number of PRs in **Seen in**. When you meet an existing entry again, add your PR number to that line. There is no separate Tally line.

- **At a tally of 5:** write a **Proposal** for a skill or hook that would prevent or speed up the problem. Present it to the user, record their decision in **Status**, and commit adopted skills to `.claude/skills/` or adopted hooks to `.claude/settings.json`.

**Types:** `mistake` · `issue` · `difficulty` · `efficiency`
**Status:** `open` · `proposal pending user` · `adopted` · `declined` · `resolved`

---

### L1. Agents cannot approve PRs opened under the user's account

- **Type:** issue

- **Seen in:** #1, #2, #3, #4, #5

- **Detail:** GitHub rejects the approval ("Can not approve your own pull request") because the agent's PRs are authored by the user's account.

- **Resolution:** Merge on green CI is the approval step (written into `CLAUDE.md`).

- **Proposal:** A `ship-pr` skill (`.claude/skills/ship-pr/SKILL.md`) that runs the whole ship sequence:
  1. Sync with `origin/main`.
  2. Run lint, typecheck, test and e2e.
  3. Push and open a draft PR with the template.
  4. Subscribe to the PR, wait for CI, mark it ready and squash-merge.
  5. Update `docs/WORKPLAN.md` and `docs/LEARNINGS.md`.

  It removes repeated manual steps and the failed approve call.

- **Status:** adopted (`.claude/skills/ship-pr/SKILL.md`, approved by the user)

### L2. Vitest 2 bundles its own Vite 5 types, which clash with Vite 6

- **Type:** issue

- **Seen in:** #1

- **Detail:** `tsc` failed on `vite.config.ts` plugin types.

- **Resolution:** Use Vitest 3 with Vite 6. Check that peer versions line up when upgrading.

- **Status:** resolved

### L3. Controlled inputs backed by async IndexedDB live queries lag

- **Type:** mistake

- **Seen in:** #5

- **Detail:** The theme radio didn't visibly change on click until the Dexie live query returned. Playwright reported "Clicking the checkbox did not change its state".

- **Resolution:** Keep optimistic local state, persist in the background, and clear the optimistic value once the stored value matches. Use this pattern for all settings.

- **Status:** resolved

### L4. Width 100% plus padding overflows without border-box

- **Type:** mistake

- **Seen in:** #2

- **Detail:** Mock-up phones overlapped neighbouring grid columns.

- **Resolution:** Global `box-sizing: border-box` (now in `src/styles/global.css`).

- **Status:** resolved

### L5. Some research sites are blocked by the session's network policy

- **Type:** difficulty

- **Seen in:** #2, #22, #29, #35, #80

- **Detail:** `tartandictionary.org` doesn't resolve from cloud sessions (curl), so sett data came from search-result snippets. In W1-I it was reachable through WebFetch, and `tartanregister.gov.uk` loads but hides thread counts behind a login. W1-M (audio) also hit `isca-archive.org`, `learn.microsoft.com`, `docs.cloud.google.com` and `commonvoice.mozilla.org`; its findings are search-snippet only and marked unverified.

- **Resolution:** Data tasks should record exact source URLs and mark data `verified: false` until it's checked. Ask the user to allow-list hosts if direct access is needed.

- **Proposal:** A short `research-sources` skill listing which hosts work with which tool (WebFetch vs curl) and their licence terms, so data tasks skip the trial and error.

- **Status:** adopted (`.claude/skills/research-sources/SKILL.md`, approved by the user)

### L6. A brand-new repo has no `main` branch, so PRs can't be opened

- **Type:** issue

- **Seen in:** #1

- **Resolution:** Create a README-only initial commit on `main` (with the user's permission), then merge it into the work branch.

- **Status:** resolved

### L7. A chained shell command can abort part-way

- **Type:** mistake

- **Seen in:** #5

- **Detail:** `git rm` refused files with local changes, which stopped the rest of the `&&` chain, so files that should have been removed were left behind.

- **Resolution:** Check `git status` after file moves, and prefer explicit `rm` for untracked or edited files.

- **Status:** resolved

### L8. Installing every dependency up front avoids lockfile conflicts

- **Type:** efficiency

- **Seen in:** #5

- **Detail:** `package.json` and `package-lock.json` conflict whenever parallel PRs add dependencies.

- **Resolution:** F1 installs all vertical-slice dependencies once. Later dependencies go through a dedicated `deps:` PR.

- **Status:** resolved

### L9. Building UI straight from mock-ups leads to loose interpretation

- **Type:** difficulty

- **Seen in:** #5

- **Resolution:** The tech lead transcribes mock-ups into exact specs (`docs/WORKPLAN.md` Appendix B) before UI tasks start. Agents build to the spec.

- **Status:** resolved

### L10. Placing settings in the navigation

- **Type:** difficulty

- **Seen in:** #5

- **Detail:** The mock-up had four nav items but the theme setting needed a home.

- **Resolution:** Settings is the fifth bottom-nav item, approved by the user. When an implementation needs something the mock-up lacks, record the decision in the spec (Appendix B) and confirm it with the user.

- **Status:** resolved

### L11. Fresh cloud sessions have no `node_modules`

- **Type:** difficulty

- **Seen in:** #12, #13, #11, #9

- **Detail:** `npm run lint`, `typecheck` and `test` failed with missing-package errors until dependencies were installed.

- **Resolution:** Run `npm ci` before the first check in a new session.

- **Proposal:** A SessionStart hook that installs npm dependencies in cloud sessions. Measured: a clean install takes about 5 seconds, and a repeat run is skipped in about 4 ms.

- **Status:** adopted (`.claude/hooks/session-start.sh`, registered in `.claude/settings.json`, approved by the user)

### L12. Testing-library does not auto-clean between tests here

- **Type:** mistake

- **Seen in:** #13, #33 (logged again as L18), #62, #65

- **Detail:** Component tests saw buttons left by earlier renders because Vitest globals are off, so RTL's automatic cleanup never registered.

- **Resolution:** Call `afterEach(cleanup)` in each component test file (or add it to `tests/setup.ts` in a task that owns it).

- **Proposal:** Third sighting (with L18). Register `afterEach(cleanup)` once in `tests/setup.ts`, so no component test file can forget it, and merge L18 into this entry.

- **Status:** adopted (W3-G #65, approved by the user). `tests/setup.ts` now runs `afterEach(cleanup)` for every test, and `tests/unit/setupCleanup.test.tsx` guards it. Per-file calls are harmless and can stay.

### L12. Off-by-one between a step counter and the contract's meaning

- **Type:** mistake

- **Seen in:** #10

- **Detail:** `markLearned` set `seededStep: 0`, which re-used the 1-day interval on the first review. The contract comment in `types.ts` ("0 = next interval 1d, 1 = 4d …") was right, and the tests caught the mismatch.

- **Resolution:** Read the contract's field comments before implementing, and write the test against the contract's wording.

- **Status:** resolved

### L13. Parallel sessions pick the same next learning ID

- **Type:** issue

- **Seen in:** #10, #20, #66

- **Detail:** Two sessions each added "L11", which caused a merge conflict in `docs/LEARNINGS.md`. The same happens with task IDs: #62 and #63 both claimed W3-F, and #63 was renumbered to W3-G when it synced with main.

- **Resolution:** When syncing with main, keep both entries and renumber yours to the next free ID. This is cheap to resolve; keep appending new entries at the end of the file.

- **Status:** resolved

### L14. Parking work while an earlier PR on the same branch is in CI

- **Type:** difficulty
- **Tally:** 1
- **Seen in:** #15
- **Detail:** Only one remote branch is allowed per session. While W1-D's PR was waiting on CI, the finished W1-F files couldn't be pushed without joining that PR, and the stop hook objects to untracked files.

- **Resolution:** Commit the next task to a local-only staging branch. After the earlier PR merges, reset the work branch to `origin/main`, cherry-pick the staging commit, and ship it.

- **Status:** resolved

### L14. LEARNINGS.md edits inside task PRs cause repeated merge conflicts

- **Type:** issue

- **Seen in:** #11

- **Detail:** Parallel task PRs all edited `docs/LEARNINGS.md` (and WORKPLAN rows), so squash-merging needed several conflict-resolving syncs.

- **Resolution:** Update `LEARNINGS.md` only in a separate docs-only PR after the task PR has merged (user decision). Merge conflicts themselves are not tallied.

- **Status:** resolved

### L15. Data tasks with no dictionary access can only produce unreviewed drafts

- **Type:** difficulty

- **Seen in:** #22, #80

- **Detail:** W1-J (prepositions, core vocabulary, topics) needed frequency evidence, but no dictionary or corpus host was reachable. Vocabulary came from model knowledge, so there are no honest `freqRank` values.

- **Resolution:** Mark every entry `review: unreviewed`, omit `freqRank`, and state the limits in `content/SOURCES.md`. A Gaelic speaker or W3-B should verify. Also tallied against L5.

- **Status:** open

### L16. A validator that needs data nobody has written yet

- **Type:** difficulty

- **Seen in:** #21

- **Detail:** W1-H must require Ferguson and Murchison tartans, but `content/` was empty until the data tasks landed, so a strict check would have failed CI on day one. Main also moved twice during CI, each time conflicting in `docs/WORKPLAN.md`.

- **Resolution:** The required-clan check applies only once a tartan exists, and warns otherwise. Generated JSON is committed and CI fails if `npm run content` changes it. After resolving a conflict, re-run `npm run content` in case newly merged data changes the output.

- **Status:** resolved

### L17. A pre-existing test sits outside the task's owned test folder

- **Type:** difficulty

- **Seen in:** #26

- **Detail:** `tests/unit/db.test.ts` (from F1) tests the settings helpers, but W1-K owns `tests/unit/db/**`, so the new tests went in that folder and the old file was left alone.

- **Resolution:** Keep `db.ts`'s v1 exports (`getSetting`, `setSetting`, `db`) unchanged so it keeps passing. Move it into `tests/unit/db/` in a later tidy-up.

- **Status:** open

---

## Entries by slug

New entries use a short slug heading (`### some-short-slug`) and go in **alphabetical order** in this section, not at the end. Different insertion points are what keep parallel PRs from conflicting. Keep a blank line between fields. Entries above this line keep their original `L` numbers, which other docs refer to.

### allowed-host-lag-in-webfetch

_After allowing a host, `curl` worked but `WebFetch` still said ENOTFOUND._

- **Type:** difficulty

- **Tally:** 1

- **Seen in:** #45

- **Detail:** Adding Wikipedia and Wikimedia hosts to the environment allowlist took effect for `curl` within seconds, while `WebFetch` kept failing for several minutes. Wikimedia's API also rate-limited a few quick requests.

- **Resolution:** After an allowlist change, test with `curl` first, space out requests, and retry `WebFetch` later. Gutenberg also returned 503 with a one-hour `Retry-After`, so it may rate-limit the session proxy.

- **Status:** open

### approximate-setts-unblock-ui

_Real setts were blocked on licences, so UI work waited._

- **Type:** efficiency

- **Tally:** 1

- **Seen in:** #44, #45

- **Detail:** W1-I stayed blocked on a licence-compatible source, which also held back W2-E and W2-F. Placeholder setts written from general knowledge of each tartan's colours unblock the screens, as long as they are labelled honestly.

- **Resolution:** 26 placeholders were added with `verified: false` and "Approximate placeholder" in the provenance. `W-TARTAN-EXACT-SETTS` tracks replacing them. When data is blocked, ship clearly labelled stand-ins plus a follow-up task rather than waiting.

- **Status:** resolved

### attested-links-hide-pronominal-forms

_Existing sentences link `ris` and `leis` only to the bare preposition, even where they mean "to him" and "with him"._

- **Type:** issue

- **Seen in:** #87, #89

- **Detail:** A linker that trusts existing token links first never offered `form:ri.3sg-m` or `form:le.3sg-m`, so new sentences would have repeated the mislink. A position rule ("a word follows, so it's the bare preposition") was also wrong for `Is toigh leis i` and `Is fuath leis eud`, where the word after the form is the object of the liking, not of the preposition.

- **Resolution:** `scripts/link-sentences.ts` now joins exact lexicon spellings to attested links, and picks the bare preposition only before an article, noun, numeral or possessive. `is toigh / is fuath le` + noun needs an explicit `{form:…}` override. **#89:** the rule looked only at the next word's first reading, so in `dragh air a' chòcaire` it saw `a'` as the verbal particle and took `air` as "on him". It now checks every reading. `air a seanmhair` still needs `air{lex:air}`, because `a` is both "her" and the particle in `a bhith`. After each batch, list every form-or-preposition spelling with the word that follows it, and read that list. Existing mislinks in older sentence files are not yet fixed; that belongs to a content review pass.

- **Status:** open

### autofocus-once-per-card

_Autofocusing a typed answer field must not re-grab focus on re-render, or it hijacks keyboard switching._

- **Type:** efficiency

- **Tally:** 1

- **Seen in:** #68

- **Detail:** Focus in an effect keyed only on the card (`itemId`, `card`, exercise kind), or on mount for a component remounted per item. Never focus from `onChange` or an unkeyed effect. A stale local branch also needed resetting to `origin/main` before work.

- **Resolution:** Done in `LoomScreen` and `ExercisePanel`.

- **Status:** resolved

### check-mockup-before-designing

_A placeholder in the app can be a placeholder in the mock-up too._

- **Type:** efficiency

- **Seen in:** #62

- **Detail:** The user asked for nicer nav buttons and to check whether the mock-up already had a design. Round 2 draws the nav icons as the same placeholder squares the app uses (`.nav i` in `design/mockups/round2.html`), and B10 had deferred real icons with a pointer to "B11", a number since given to the Tangles spec. Reading the mock-up CSS settled it in one step. Drawing the icons in a scratch HTML page and screenshotting them at 96px and 24px caught a shuttle that read as an eye before any app code was written.

- **Resolution:** Grep the mock-up's CSS and JS for the element before designing. Prototype icons as standalone SVG and screenshot them at real size in both themes. When a spec points at another section, check that the section still says what the pointer expects.

- **Status:** resolved

### content-bundle-size

_The content is bundled into the main JS chunk, so every word adds to first load._

- **Type:** issue

- **Tally:** 1

- **Seen in:** #80, #91

- **Detail:** Growing the content to 1,387 lexemes and 1,156 sentences took the main chunk from 595 kB to 1.63 MB (238 kB gzip). `src/content/index.ts` loads all generated JSON eagerly.

- **Resolution:** Fine for now. If content keeps growing, load each topic's items lazily or ship compact JSON. **#91:** the main chunk reached 2.12 MB in W-PREP-COVERAGE wave 3, over Workbox's 2 MiB precache default, so `vite build` failed. Silently, the chunk would have dropped out of the offline precache. The limit is now 8 MiB (`vite.config.ts`). Full sentence coverage is projected at about 3.5 MB; lazy per-topic loading is the next step if it grows past that.

- **Status:** open

### known-items-leak-into-clozes
_What the learner already knows must be checked wherever an exercise singles out a word._

- **Type:** mistake

- **Seen in:** #63

- **Detail:** Words marked "I already know this" were still blanked in the clozes for their sentences, and a cloze picked any token at random, so a word could be reviewed before it was due. A sentence typed correctly the first time had no "I already knew this" option. The user found both in real use.

- **Resolution:** `clozeTargets` limits a blank to words woven in this run or due for review. With none, the sentence is typed whole. A first correct sentence answer offers "I already knew this". When adding a way to mark something known, check every builder that picks a target.

- **Status:** resolved

### long-scarf-fills-then-freezes

- **Type:** issue

- **Seen in:** #69, #70, #71

- **Detail:** Both scarf views squeezed their bands once the cloth was full (the strip at about 19 items on a phone, the detail scarf at 40), so learning more stopped showing. L20 fixed the empty and part-woven states but not the full state. The user reported it after weaving a long scarf.

- **Resolution:** Spec B13 (task W3-H): bands keep their size, the detail scarf becomes a draggable window with edge fades and off-screen moth markers, and the strips show their newest end. Any progress visual needs a spec for what happens after it is full, not only the empty and part-woven states.

- **Status:** open

### merged-branch-push-rejected

_After a squash merge, the next push to the same session branch was rejected._

- **Type:** difficulty

- **Seen in:** #87

- **Detail:** The branch was restarted from `main` after its docs PR (#86) squash-merged, but the remote branch still held the pre-squash commit, so the push was non-fast-forward. Force-with-lease was refused by the session's permission check.

- **Resolution:** `git fetch origin <branch> && git merge --no-edit FETCH_HEAD`, then push. The merged commit adds no diff against `main`, and the squash merge of the next PR hides it.

- **Status:** resolved

### moth-hidden-by-canvas-edge-or-fade

_The perched moth was drawn where nobody could see it._

- **Type:** issue

- **Seen in:** #72

- **Detail:** B2 placed the moth at a fixed 13px right of its hole, which on the 64px detail scarf puts most of it past the canvas edge. After B13 added edge fades and moth markers, a hole inside a faded edge could also get the moth, hidden under the fade and the marker. Unit tests passed both times; only a screenshot showed it.

- **Resolution:** `mothPosition(h, g)` perches on whichever side has room and otherwise clamps inside the canvas. `perchHole` skips holes inside a faded edge. Check any canvas sprite at the canvas edges and under overlays with a screenshot, not just a unit test of its coordinates.

- **Status:** resolved

### no-project-details-in-user-agent

_A descriptive User-Agent nearly carried the project owner's handle to an outside service._

- **Type:** mistake

- **Tally:** 1

- **Seen in:** #45

- **Detail:** When Wikimedia rate-limited `curl`, a retry with a descriptive User-Agent included the repository owner's GitHub handle. The permission classifier blocked it.

- **Resolution:** Use a generic client name in headers sent to outside services. Never put the user's name, repo or contact details there without their approval.

- **Status:** resolved

### conflicted-pr-never-gets-ci

_A PR that conflicts with `main` never gets CI, so the session waits forever._

- **Type:** issue

- **Seen in:** #30, #63

- **Detail:** GitHub does not start `pull_request` workflows for a PR that cannot merge cleanly. `ship-pr` waited for a check-suite event that never came, and the user had to notice. Most conflicts are in `docs/WORKPLAN.md` and `docs/LEARNINGS.md`, where every session edits the same table rows or appends at the end of the file.

- **Resolution:** `ship-pr` step 5 now reads `mergeable_state` straight after opening the PR, schedules a `send_later` fallback, and re-checks on every wake. `.github/workflows/conflict-notifier.yml` comments on open PRs that conflict after `main` moves. A stale "mark done" commit left on a reused branch also caused one; check the branch against `origin/main` before starting. The docs layout was also changed so parallel edits land on different lines (see `docs-layout-avoids-conflicts`).

- **Status:** adopted (skill and workflow, approved by the user)

### docs-layout-avoids-conflicts

- **Type:** efficiency

- **Seen in:** #31

- **Detail:** Git reports a conflict only when two changes touch the same or adjacent lines. Table rows in `docs/WORKPLAN.md` (status at the end of a long line, neighbours directly below) and entries appended to the end of `docs/LEARNINGS.md` collided every time sessions ran in parallel.

- **Resolution:** Each task is its own block with its **Status** on its own line, and every field is separated by a blank line. Learnings have no stored tally (count the PRs in **Seen in**), a blank line between fields, and new entries go in alphabetical order by slug instead of at the end. Splitting into one file per entry was rejected as heavier than needed.

- **Status:** adopted

### override-syntax-leaked-into-text

_Eleven shipped sentences showed `air.3sg-m` to learners, e.g. "Tha blas math air.3sg-m."_

- **Type:** mistake

- **Seen in:** #89

- **Detail:** An earlier batch's throwaway generator took `word|id` style overrides and wrote the token links correctly, but left the override text in `gd`. The content build only checks token links, not that `gd` matches its tokens, so nothing caught it. It was found while checking coverage counts that looked too high.

- **Resolution:** `tests/unit/content/sentenceText.test.ts` checks that every sentence's `gd` equals its tokens joined, and that no `gd`/`en` contains an item id or person code. The committed `scripts/link-sentences.ts` builds `gd` from the tokens. A schema-level check in `src/content/build.ts` would catch this at `npm run content` time; that belongs to the content pipeline's owner.

- **Status:** resolved

### rating-needs-no-next-step

_After choosing Hard, Good or Easy, a "Next thread" button still appeared._

- **Type:** mistake

- **Tally:** 1

- **Seen in:** #76

- **Detail:** A review rating is the learner's "done with this one", but the session store only saved it and waited for a separate Next tap, so the learner tapped twice and expected the rating to advance. Found by the user in real use.

- **Resolution:** `rate()` in the session store now shows the next card itself. A miss has no rating, so it still shows Next. Check each flow for steps that repeat a choice the learner has already made.

- **Status:** resolved

### react-wheel-listeners-are-passive

_A scarf window that moves on the mouse wheel couldn't stop the page scrolling through React's `onWheel`._

- **Type:** efficiency

- **Seen in:** #70

- **Detail:** React registers `wheel` (and touch) listeners as passive, so `preventDefault()` in `onWheel` is ignored and the page scrolls with the scarf.

- **Resolution:** Add a native listener with `{ passive: false }` in an effect, and call `preventDefault()` only while the element can still move that way, so the page scrolls at the ends. For pointer drags over tappable children, capture the pointer only after a small threshold (6px), or the capture swallows taps on the children.

- **Status:** resolved

### reweave-item-focus-needs-store-api
_The Scarf screen links a hole to `/reweave/:id?item=…`, but the session store cannot start on a chosen item._

- **Type:** issue

- **Tally:** 1

- **Seen in:** #49

- **Detail:** Spec B5 says a tapped hole opens the reweave "focused on that item". `startReweave` only takes a scarf id and orders by overdue, and the store is outside W2-H's Owns paths, so the screen ignores `?item=`.

- **Resolution:** Follow-up: let `startReweave(scarfId, firstItemId?)` move that item to the front of the queue (W2-B owner), then read the param in `ReweaveScreen`.

- **Status:** open

### preselect-link-needs-other-screen

_A link from one screen that pre-fills another is two tasks, because each screen has its own owner._

- **Type:** difficulty

- **Seen in:** #47

- **Detail:** B9 says "Use for a new scarf" opens `/new` with the tartan pre-selected, but `NewScarfScreen` belongs to W2-E and was already merged.

- **Resolution:** The Library navigates to `/new?tartan=<id>` and the New scarf side was added as W2-E2 instead of editing outside Owns. Specs for cross-screen links should name the query parameter up front. W2-E2 then added the `?tartan=` handling, including paging so a tartan beyond the first nine is visible.

- **Status:** resolved

### settings-control-outside-owns
_A task's UI hook-up can fall outside its Owns paths: split it into its own task._

- **Type:** difficulty

- **Tally:** 1

- **Seen in:** #41

- **Detail:** W2-B asked for a dev time-travel control in Settings, but `src/ui/screens/Settings/**` and `src/main.tsx` belong to no W2-B path.

- **Resolution:** Built the clock service and its persistence in W2-B and added W2-B2 for the Settings control, instead of editing outside Owns.

- **Status:** resolved

### shared-exercise-panel-before-loom
_Reweave and Tangles needed the B6 question card before the Loom screen (W2-G) existed._

- **Type:** difficulty

- **Tally:** 1

- **Seen in:** #49

- **Detail:** B7 and B11 reuse the Loom's exercise card, feedback line and typed input. W2-G owns `src/ui/screens/Loom/**`, so W2-H built `Reweave/ExercisePanel` and Tangles imports it.

- **Resolution:** When W2-G lands, move `ExercisePanel` to `src/ui/components/` in a small refactor PR and use it from all three screens (second real use; avoid duplicating it).

- **Status:** open

### shelf-length-and-owned-paths

- **Type:** difficulty

- **Tally:** 1

- **Seen in:** #39, #72

- **Detail:** W2-C needs a scarf's length in ells, but the per-kind weighting belongs to W2-B (not a dependency). W2-C also owns only `src/ui/screens/Shelf/**`, while vitest only runs `tests/unit/**` and the e2e smoke test hard-coded the morning greeting that B4 makes time-dependent.

- **Resolution:** Kept the ell constants (word 0.02, form 0.03, sentence 0.06) in `Shelf/shelfModel.ts`, to move into W2-B's services. Put tests in `tests/unit/shelf/`. Made the smoke test accept either greeting. "Reweave {N} holes" uses the hole count of the target scarf, which B4 leaves ambiguous.

- **Status:** resolved (the shelf now uses the shared length table, #72)

### draft-next-wave-during-ci

_Drafting the next batch while the current PR's CI runs halved the time per wave._

- **Type:** efficiency

- **Seen in:** #95, #96, #98, #99, #100, #101, #102

- **Detail:** W-PREP-COVERAGE shipped two topics per PR. Each PR spent a minute or two in CI, plus merge-on-green. Drafting the next two topics in the scratchpad during that wait, and dry-running `npm run link-sentences` (then deleting its output, so the open PR's branch stayed untouched), meant every wave was already linked and checked when the previous one merged. Most problems were caught in the dry run: duplicates of existing sentences, lexicon spellings (`ocras` not `acras`, `gearr` for `gheàrr`), ambiguous words (`saor`) and missing cells. The `write-sentences` audit then took about a minute per wave.

- **Resolution:** For multi-PR content work, prepare wave N+1 while wave N is in CI. After a dry run, `rm` the generated file and check `git status` before touching the branch. Re-link on fresh `main` after the merge, because the linker deduplicates against what has merged.

- **Status:** resolved

### ell-weighting-has-no-owner-yet

_The spec says per-kind length weighting is "in W2-B", but a screen needs it first._

- **Type:** difficulty

- **Seen in:** #37, #39, #41, #72

- **Detail:** B2 and B5 show a scarf's length in ells and say the kind weighting lives in W2-B. W2-D (scarf detail) merged first, with no service to ask. A UI task cannot edit `src/app/services/**`.

- **Resolution:** W2-D keeps a small `ELLS_PER_ITEM` table in `src/ui/screens/Scarf/scarfView.ts` (word 0.04, form 0.03, sentence 0.08). W2-B should own the table and W2-C (shelf) must use the same numbers, or the two screens will disagree. Placeholder values; tell the user before they become permanent. W2-B now owns it as `ELLS_PER_KIND` in `src/app/services/length.ts` with the same numbers; the Scarf and Shelf screens should switch to importing it. Shelf used different numbers (0.02, 0.03, 0.06), so a 120-word scarf read 2.4 ells on the shelf and 4.8 on its own screen. W3-I (#72) removed both private tables: every screen now uses `ellsForItem` / `ELLS_PER_KIND`.

- **Status:** resolved

### skill-proposal-threshold

_Skill and hook proposals now wait for a tally of 5, not 3._

- **Type:** efficiency

- **Seen in:** #32

- **Detail:** At a tally of 3 the proposals came up often (L5 hit 3 in its third PR), and each needed the user's attention. Proposals named in plain terms also confused: "the resources skill" was misnamed in chat before it was explained.

- **Resolution:** The user raised the threshold to 5 in `CLAUDE.md`, this file and `ship-pr`. When asking about a proposal, give its exact name and say in two lines what it is and what it saves.

- **Status:** adopted

### skill-snippet-shell-quoting

_The first wave run under the new `write-sentences` skill hit a bug in the skill itself._

- **Type:** mistake

- **Seen in:** #94, #95

- **Detail:** The audit snippet was written as `node -e '…'`, and the token list inside it contains `a'`, which ends the single-quoted shell string. The command failed with "unexpected EOF". The skill had been written from snippets that were run from heredocs, and was never run as written. The same session's Python edit then failed because the skill text contained the heredoc's own `EOF` delimiter.

- **Resolution:** The skill now uses `node - <<'JS'`. Before committing a skill, run each of its commands exactly as written. Choose heredoc delimiters that can't appear in the body. Also recorded in the skill: `fàilte` has only a phrase lexeme (`lex:phrase-failte`), so `cuir fàilte air` links to it, which is expected until a noun entry exists.

- **Status:** resolved

### strip-cue-promised-a-drag

- **Type:** mistake

- **Seen in:** #74

- **Detail:** B13 gave the shelf and loom strips an edge fade and a chevron but said they are "not draggable". A fade and chevron mean "there is more this way", so the learner swiped and nothing moved. Found by the user in real use, not by the spec or tests. The layout functions already took an `offset` for the strip, so only the component held it back.

- **Resolution:** Strips now drag sideways (W3-J, B13 amended), with `touch-action: pan-y` so vertical swipes still scroll the page. When a spec adds a cue that something can move, give it the matching gesture, or leave the cue out.

- **Status:** resolved

### tartan-dictionary-licence

_Tartan Dictionary data has an NC-ND upstream and no stated licence._

- **Type:** issue

- **Seen in:** #29

- **Detail:** One Tartan Dictionary page names `thetartan/tartan-database` (CC BY-NC-ND 4.0) in its data chain, which clashes with our CC BY-SA content licence. WebFetch summaries also garble sett strings (some stripe codes look wrong), so none can be marked verified. Guessed page URLs often 404.

- **Resolution:** The user chose to drop the setts. They were removed before merge, `content/tartans/SOURCES.md` records what is still needed, and the follow-up is `W-TARTAN-SOURCES` in the workplan Backlog. Before copying data from any site, check its licence and its upstream chain.

- **Status:** resolved

### sentences-from-generator-script
- **Type:** efficiency

- **Tally:** 5

- **Seen in:** #36, #80, #87, #89, #92

- **Detail:** Hand-writing token lists for 48 sentences is error-prone. A throwaway script that takes plain Gaelic text, looks each word up in the lexeme and form YAML by surface form, and fails on any word that is missing or ambiguous (for example `air`, `ann`, which are both a lexeme and a 3sg-m form) caught every link problem before `npm run content` ran.

- **Resolution:** For future sentence batches, keep the script outside the repo (scratchpad), use `word|id` overrides for ambiguous surface forms, and map lenited forms to their base lexeme explicitly. A corpus lookup was not possible in this session, so every sentence is `review: generated`. **Update (#87):** the third rewrite of this throwaway script led to committing it as `npm run link-sentences` (`scripts/link-sentences.ts`, tested). It learns links from existing sentences, removes lenition and t-/h-/n- prefixes, and takes `word{id}` overrides. Use it rather than writing another. `npm run coverage` shows which topic × form cells still need sentences.

- **Proposal (tally 5):** a skill, `.claude/skills/write-sentences/SKILL.md`, for any sentence batch. Steps: run `npm run coverage -- --topic <id>` for the gaps; draft `gd | en` lines in the scratchpad, using the per-preposition constructions in `content/SOURCES.md`; run `npm run link-sentences -- <draft>` and resolve each reported word with an override or a rewrite (never `{-}` for a real word); `npm run content`; then audit every ambiguous spelling (`air`, `ann`, `às`, `leis`, `ris`, `do`, `a'`) against the word that follows it, using a one-line script the skill provides. It would also list the known traps: `is toigh leis` + noun, `air a` + noun, duplicate `gd` across files, and the precache limit. Expected effect: each wave starts at the right step, and the audit stops being something remembered only after a bug.

- **Status:** adopted (user approved; `.claude/skills/write-sentences/SKILL.md`)

### content-prs-regenerate-json

_Content PRs must commit the regenerated `src/content/generated/`._

- **Type:** mistake

- **Seen in:** #29, #80, #87, #89, #92, #95, #96, #98, #99, #100, #101, #102 (regenerated in the same PR, so CI passed first time)

- **Detail:** CI runs `npm run content` and fails if `src/content/generated` differs. A data-only PR (W1-I) added tartans without regenerating, so CI went red. That folder is outside a data task's Owns paths.

- **Resolution:** After changing anything under `content/`, run `npm run content` and commit the generated JSON in the same PR.

- **Status:** resolved

### L18. Testing Library does not auto-clean without Vitest globals
- **Type:** difficulty

- **Tally:** 1

- **Seen in:** #33

- **Detail:** With several `render` calls in one test file, earlier renders stayed in the DOM, so `getAllByRole` counted buttons from other tests.

- **Resolution:** Component test files call `afterEach(cleanup)`. Now done once in `tests/setup.ts`; see L12, which this duplicates.

- **Status:** resolved

### ud-treebank-frequency-source

_An openly licensed Gaelic corpus is reachable from cloud sessions._

- **Type:** efficiency

- **Tally:** 1

- **Seen in:** #80

- **Detail:** Dictionary and corpus hosts (faclair.com, learngaelic.scot, tatoeba.org, dasg.ac.uk) were refused, but `raw.githubusercontent.com` works with `curl`. The UD Scottish Gaelic treebank (ARCOSG, CC BY-SA 4.0) has about 84,000 lemmatised tokens, enough for honest `freqRank` values.

- **Resolution:** Rank by lemma count (method in `content/SOURCES.md`). Gaelic homographs (`a'` as article or verb particle, `do` as to, your or past particle, `'s`, `na`, `air`, `às`) need context rules or `word|id` overrides when linking sentence tokens. Recorded in the research-sources skill.

- **Status:** resolved

### word-ladder-has-no-cloze
_Words and forms have no sentence to blank, so the ladder's middle rung needs a rule._

- **Type:** difficulty

- **Tally:** 1

- **Seen in:** #41

- **Detail:** The ladder is recognise, cloze, type, but `buildCloze` only takes sentences. A word on the cloze rung had no exercise. A recognise card with fewer than two options (a tiny scarf) was also unanswerable.

- **Resolution:** `buildExercise` falls back to typing for a word on the cloze rung, and for any choice with fewer than two options. Review questions use choice for the first two reviews, then typing. If the PRD wants words in context, that needs sentences and belongs in a later task.

- **Status:** resolved

### placeholder-headings-in-e2e
_A smoke test that asserts a placeholder's heading breaks when the real screen lands._

- **Type:** issue

- **Tally:** 1

- **Seen in:** #48

- **Detail:** `tests/e2e/smoke.spec.ts` expected the Loom's placeholder heading "At the loom". B6's empty state replaced it, so the nav test failed locally.

- **Resolution:** Screen tasks update the smoke test's expected heading in the same PR and note it as outside their Owns paths. Run `npm run e2e` before pushing.

- **Status:** open

### L19. Raw content tags and dead-end session screens reached learners

- **Type:** issue

- **Tally:** 2

- **Seen in:** #54, and the follow-up that carries resting items into a new batch

- **Detail:** The New scarf and Scarf screens showed machine tags (`topic:love`, `prep:aig`), and the Loom ended every batch, or a wait on a missed thread, with only "Back to the shelf", so a learner could not keep weaving.

- **Resolution:** (follow-up) "Keep weaving" alone was not enough: while a missed item rested, it re-offered that same item. `startLearning` now takes the previous session, skips its resting items and carries them into the next batch; when a scarf has no new words left the Loom recommends subjects to add (`recommendTopics`).  `tagLabel` (src/domain/tagLabel.ts) is the one place that turns a tag into display text; `TagPicker` takes a `format` prop. A finished or resting Loom offers "Keep weaving", which starts the next batch. Any screen that shows content to a learner should format it, and no end state should lack a way forward.

- **Status:** resolved

### L20. The scarf was drawn full-size from the first moment

- **Type:** issue

- **Tally:** 1

- **Seen in:** #60

- **Detail:** `paintScarf` filled the whole cloth every time. Woven items only placed moth holes and the shuttle sweep, so a brand-new scarf looked finished and never changed as the learner wove. The B2 spec said bands spread evenly along the strip, which hid the problem: nothing said what an empty or part-woven scarf looks like.

- **Resolution:** `wovenRect` gives the woven part of the cloth. The strip grows left to right by 16px per item, and the detail scarf grows downward with the newest band at the top. The unwoven part is a dashed outline. Specs for any progress visual must describe the empty, part-woven and full states.

- **Status:** resolved

### L15. Listing a topic as a starter before it has vocabulary lets users build an empty scarf
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #60, #80
- **Detail:** All PRD themes were offered as starters, but only love and languages had words. A tester picked nature, hills, wild animals, food and greetings and was told "out of words" straight away.
- **Resolution:** Added 20+ words or phrases for each of those five topics. Remaining starters (weather, music, sport and others) are still empty. Either fill them or hide a starter until it has items (follow-up). (#80) A topic with words but no sentences was the next gap. Every topic now has 50+ new words, every one used in a sentence. A check that every topic has sentences that unlock in its first batches would catch a regression.
- **Status:** resolved

### L21. Stubbing `matchMedia` in Playwright: a MediaQueryList's `matches` is read-only

- **Type:** mistake

- **Tally:** 1

- **Seen in:** #58

- **Detail:** `Object.assign(real('all'), { matches: true })` threw inside the page, so the whole app failed to render and the test timed out looking for a heading.

- **Resolution:** Wrap the real list in a `Proxy` that overrides only `matches` and binds functions to the target. A test that "finds nothing" may mean the page crashed; check the console first.

- **Status:** resolved

### L22. Install-banner rules belong in a pure function with injected `now`

- **Type:** efficiency

- **Tally:** 1

- **Seen in:** #58

- **Detail:** Keeping the show/hide rules (touch only, standalone, installed, 14-day snooze, iOS vs native) in `src/domain/installPrompt.ts` made them testable without a browser; the hook and e2e tests only cover wiring. Browser detection stays in the app layer.

- **Status:** resolved

### L23. A scarf filter by tags starves its own sentences
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #60
- **Detail:** `candidateItems` kept only items matching the scarf's tags, so a preposition scarf never offered `tha` or the nouns its sentences need. Those sentences could never unlock and the learner only saw prepositions as bare words.
- **Resolution:** Candidates now include the words of matching sentences (`scarfItems`). Test content against a realistic filter, not only a filter that matches every word.
- **Status:** resolved

### L24. Quizzing a word before showing it is frustrating
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #60, #63
- **Detail:** The first card for a new word was a multiple-choice question. Found by the user in real use, not by tests.
- **Resolution:** An introduce card (word and meaning only) comes first. Check each new flow from the learner's chair, not just the data model.
- **Status:** resolved

### L25. An e2e test that depends on the time of day passes in the morning and fails after noon
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #60
- **Detail:** `install.spec.ts` looked for the morning greeting only. The Shelf greets "Feasgar math!" after 12:00, so CI failed whenever it ran in the afternoon (UTC). `smoke.spec.ts` already accepted both.
- **Resolution:** Match both greetings, or fix the clock in the test. Never assert on text that changes with the real time.
- **Status:** resolved

### L26. A missed review must stay a moth hole and get a second try
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #78
- **Detail:** A reweave miss was scheduled 10 minutes out and dropped from the session, so the scarf read "resting" with no hole and the learner never got a second chance. Found by the user in real use.
- **Resolution:** A miss is due at once (`RELEARN_DELAY_MS = 0`), so its hole stays. The session asks it again at the end, once. A second miss tangles it; a hit mends it on the short interval. Walk each flow from the learner's chair, including leaving part-way.
- **Status:** resolved

### L27. A hole under a faded scarf edge was neither seen nor counted
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #82
- **Detail:** The strip fades the 28px at an edge with more cloth beyond it. A hole centred inside that fade counted as visible, so no moth marker stood in for it, yet the mask hid it. The shelf said "1 moth hole" with nothing to see. Found by the user in real use.
- **Resolution:** `splitHoles` takes the cloth ends and counts a hole inside a faded edge as beyond it, so the edge shows its moth and badge. Test the visibility rule the learner sees (mask included), not only the geometry.
- **Status:** resolved

### L28. A keyed component that stays mounted keeps the learner's last answer
- **Type:** mistake
- **Tally:** 1
- **Seen in:** #82
- **Detail:** The typed answer field was keyed by item id. A missed card returns with the same id, so the old text stayed in the field. Found by the user in real use.
- **Resolution:** The key also carries an attempt count that rises when an answer is cleared away. Any state that belongs to one attempt must reset per attempt, not per item.
- **Status:** resolved

### L29. A review format chosen from the schedule step can send a learner backwards
- **Type:** mistake
- **Tally:** 1
- **Seen in:** (this PR)
- **Detail:** Reviews picked "choice first, typed later" from `seededStep`, which a miss resets to 0. A learner who had typed a word was shown multiple choice again, and a sentence was blanked before it was typed. The owner spotted it while specifying context-first review.
- **Resolution:** Choose the format from the best rung passed, read from the review log, and never offer a lower one. `readyForTyped` in `src/domain/context.ts` does this. A missed typed sentence is rated Again for its words, with no easier fallback.
- **Status:** resolved

### L30. A sentence review that rates several words needs explicit scope
- **Type:** difficulty
- **Tally:** 1
- **Seen in:** (this PR)
- **Detail:** Implicit credit skips only the cloze target, so a typed sentence that also rates its words would credit them twice. `rateReview` takes `covers` and hands implicit credit only the other words. `contracts` in `types.ts` stayed unchanged: the rung is derived from the existing log.
- **Resolution:** Rate the covered words explicitly and exclude them from implicit credit.
- **Status:** resolved

### L31. Bare-word cards cannot tell apart prepositions that share an English gloss
- **Type:** difficulty
- **Tally:** 1
- **Seen in:** (this PR)
- **Detail:** `ri` and `do` (and their forms, `rium` and `dhomh`) are all "to", so a typed card showing only "to me" is a guess. Sentences need no help, because the learner should pick the preposition from the context.
- **Resolution:** An optional `cue` on words and forms, shown only on bare-word typed cards and never on sentences. Cues are drafted by Claude and sit under `review: unreviewed` with the rest of the preposition content. Add a cue whenever a new pair of look-alike glosses turns up.
- **Status:** resolved
