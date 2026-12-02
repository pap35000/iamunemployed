# Daily Job-Ad Decoder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One job-ad phrase a day on the Fun tab, three meanings to pick from, the members' split, and a separate Decoder streak that counts days played.

**Architecture:** Server stores one pick per member per day in a new `decoder` table and returns today's phrase index, counts, the member's pick, streak and best. The client holds the phrase texts and renders a card above Unicorn of the Week, modelled on the Unicorn vote flow.

**Tech Stack:** Plain JS, Cloudflare Pages Functions + D1 (SQLite locally via `dev/d1-local.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-02-daily-decoder-design.md`

## Global Constraints

- Hidden in calm mode (whole Fun tab already is; don't fetch the decoder in calm mode).
- No new personal data kinds; answers deleted with the account and included in the export.
- Database change only as a new migration step 4 in `server/db.js`.
- Keep `DECODER_PHRASES` in `server/util.js` equal to the client list length.
- Escape all text rendered into HTML; English copy, humor aimed at hiring, never at people.

## Review Focus

- A member whose local date is a day ahead of UTC: phrase index and streak use `ctx.today` (the member's local date), so they see one phrase per local day.
- Answering twice (double tap, two tabs): the first pick stays (`INSERT OR IGNORE`).
- Missing a day: streak resets to 1 on next play; best is kept.
- Signed-out request to `/api/decoder`: 401 like other member routes.
- Bad pick values (`3`, `-1`, `"1"`, missing): 400.

---

### Task 1: Server route, migration and checks

**Files:**
- Modify: `server/db.js` (append step 4), `server/util.js` (`DECODER_PHRASES = 40`, `DECODER_START = '2026-12-01'`), `server/app.js` (routes, `decoderState`, `decoder`, `answerDecoder`, export, deleteMe, route list comment), `dev/api-test.mjs`.

**Interfaces:**
- Produces: `GET /api/decoder` and `POST /api/decoder {pick}` → `{day, phrase, counts: [n,n,n], mine: 0|1|2|null, streak, best}`. `phrase = ((diffDays(DECODER_START, day) % N) + N) % N`. Streak: consecutive days ending today, or ending yesterday if not played today; best = longest run ever. Export gains `decoderAnswers: [{day, pick}]`.

- [ ] Step 1: Add checks: `Daily Decoder: one answer per member per day` (empty state `counts [0,0,0]`, `mine null`, `streak 0`; answer 1 → counts `[0,1,0]`, streak 1; second answer keeps 1; other member's answer adds to counts; picks `3`, `-1`, `"1"` → 400; signed out → 401); `Daily Decoder streak counts days played` (member plays on START-2, START-1 → streak 2 on START before playing, 3 after; skip a day → streak 1, best 3; phrase index differs on consecutive days); export has `decoderAnswers`; delete-account table list gains `decoder`; health schema expectations become 4.
- [ ] Step 2: Run `node dev/api-test.mjs`; expected: the new checks FAIL.
- [ ] Step 3: Implement migration (`decoder (day TEXT, user_id INTEGER REFERENCES users ON DELETE CASCADE, pick INTEGER, PRIMARY KEY (day, user_id))` + index on user_id), routes and handlers.
- [ ] Step 4: Run `node dev/api-test.mjs`; expected: `N of N checks passed.`

### Task 2: Decoder card on the Fun tab

**Files:** Modify `site/app/app.js` (`DECODER` list of 40 `{ad, options: [a,b,c], real, line}`, `DATA.decoder` load via `fetchInto`, `decoderHTML()`, `decode` action), `site/app/app.css`.

- [ ] Step 1: Load `/decoder` when the Fun tab opens (not in calm), with error + retry like Unicorn.
- [ ] Step 2: Before answering: tag line with streak, the quoted phrase, three option buttons (`data-action="decode" data-pick`). After: the real meaning with punchline, per-option bars with %, "your pick" and "real meaning" labels, streak/best line, "New phrase tomorrow". Focus moves to the result; toast confirms.
- [ ] Step 3: Browser check on phone (light) and desktop (dark): answer, see split, reload keeps state, no console errors.

### Task 3: Ship

- [ ] `docs/features.md` Shipped line + Ideas update; `site/features.json` first entry (area `fun`); README note if needed.
- [ ] All checks: api-test, `node --check`, JSON check, local server curl of `/app/`, `/features.html`, `/features.json`, `/api/health`, `/api/decoder` (401 signed out).
- [ ] Commit, pull --rebase, push to main.
