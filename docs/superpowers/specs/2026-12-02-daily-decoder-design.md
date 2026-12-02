# Daily Job-Ad Decoder: design

## Why

Give members a reason to open the app on a slow day: something that takes about 20 seconds,
gets a small laugh and never makes them feel worse.

## What members get

On the Fun tab, above Unicorn of the Week, a **Daily Decoder** card:

```
DAILY DECODER · DAY 3 IN A ROW
“Competitive salary”
What does it really mean?
[ We pay the market rate ]  [ We'd rather not say ]  [ Above average ]
```

After one tap:

```
✓ “We'd rather not say.”  Translation: the number would scare you.
We'd rather not say   ████████░░ 71%   ← your pick
We pay the market rate ██░░░░░░░░ 18%
Above average          █░░░░░░░░░ 11%
🔥 3 days in a row · best 5 · new phrase tomorrow
```

- One phrase a day, the same for everyone (picked by date from a fixed list).
- One answer per day, final. Right or wrong, playing keeps the streak going.
- After answering: the real meaning, how members split, your Decoder streak and best.
- The streak is separate from the check-in streak and does not feed milestones, Grind or Legends.

## Goals, non-goals, anti-goals

- Goal: quick, funny, a reason to come back tomorrow.
- Non-goals for this first slice: sharing a result card, a Decoder badge, a history of past days,
  a keyboard shortcut. These go under Ideas.
- Anti-goals: anything that punishes a wrong answer, a leaderboard of Decoder scores, humor
  aimed at people instead of the hiring process.

## Constraints

- Hidden in calm mode, like the rest of the Fun tab.
- No new kind of personal data: one answer per member per day, deleted with the account and
  included in the data export.
- API stays backwards compatible; database changes only through a new migration step.

## Approaches

- A. Job-Ad Decoder (picked): one multiple-choice phrase a day. Quickest, on-tone, the
  "how everyone answered" split gives a reason to come back.
- B. Five-letter word guess: stickier but longer, can feel like losing on a bad day, and too close
  to a well-known existing game.
- C. Daily one-tap prompt posted to the Feed: social, but more of a poll and adds pressure to write.

## How it's built

- Content: about 40 phrases, each with three meanings and the index of the "real" one plus a
  one-line punchline. Kept in `site/app/app.js`; the server keeps only the count
  (`DECODER_PHRASES` in `server/util.js`, kept in step) since right or wrong never matters to it.
  Today's phrase = days since a fixed start date, modulo the list length.
- Database: migration step 4 adds a `decoder (day, user_id, pick)` table, primary key
  `(day, user_id)`, with an index on `user_id`. Deleted with the account (foreign key cascade).
- API:
  - `GET /api/decoder`: `{day, phrase, counts[3], mine, streak, best}` for today.
  - `POST /api/decoder {pick}`: saves today's answer once (a second answer changes nothing),
    returns the same shape. Pick must be 0, 1 or 2. Same-origin and session rules as Unicorn.
  - Streak and best are worked out from the member's own rows (consecutive days ending today
    or yesterday).
  - `GET /api/me/export` includes the member's decoder answers.
- Checks in `dev/api-test.mjs`: shape, bad pick rejected, one answer per day, counts, streak,
  signed-out access refused, export includes answers.
- Docs: `docs/features.md`, `site/features.json` (area `fun`), README route list.

## Left to the builder

The exact phrases and punchlines (on tone, ~40), the card's styling within existing tokens,
and focus handling after answering (focus moves to the result line, announced politely).
