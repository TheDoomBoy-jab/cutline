# Build friction log

Notes on what went wrong while building Cutline for the Open Agentic Web Challenge, and
what changed because of it. Most of the friction sat in two places: keeping to the
agentic-web reference without forking it, and keeping every claim as honest as the code.

## 1. Customize the site, never the runtime

The challenge's skill says not to edit `runtime/`. Early on it was tempting to patch the
chat panel directly. Instead, every Cutline-specific behaviour lives in site files
(`chat-polish.js`, `agent-deck.js`), and `runtime/` stays a byte-for-byte copy.

- The first version of invariant I1 only compared Cutline's two runtime copies with each
  other, so both could drift from upstream together and still pass. I1 now checks every
  file's SHA-256 against the upstream commit pinned in `scripts/runtime-upstream.json`.
  Re-pinning is one command (`node scripts/pin-runtime.mjs ../agentic-web`).

## 2. The conformance check drives the root page

The Stage 1 page check always opens the site's root URL, even when the judge path is
`/judge-demo.html`. On Cutline's root page the chat input sits inside the studio, which
stays hidden until a visitor chooses "Explore as a guest", so the check could not find
the input and failed. The fix was small: the guest buttons now declare
`aria-controls="studio-workspace"`, which lets the check open the studio the same way a
person would. The live site has passed the check since.

## 3. A public AI proxy is a public bill

The no-key chat goes through `/api/chat`, and its URL is public in
`agent-manifest.json`. The first version only checked the request's origin. It now has a
per-visitor daily allowance, a per-minute burst limit and a global daily cap, and it
answers `429` in plain text when a limit is hit, which the runtime shows as written
(details in [security.md](security.md)). Adding a Content Security Policy needed one
exception: `X-Frame-Options` must not apply to `/bridge/`, which the partner call loads
in a frame.

## 4. Privacy copy has to match the network tab

Early copy, including the demo video, said the video "never leaves your device" and
promised zero uploads. The video itself does stay in the browser, but chat messages go
to an AI service and, with consent, a short text brief goes to Pattern Atlas. The copy
now says exactly that, and the README has a table of what stays and what is sent.

## 5. A benchmark is only as honest as its fixtures

The first benchmark had two problems:

- the "judge sample" fixture included a 1.15 s quiet opening that the real sample does
  not have;
- the "time to payoff" column dropped to 0 because the code moves the final scene first,
  not because anything was measured.

The judge-sample row now uses the real file's measured audio, which a test re-checks when
ffmpeg is available. Its frame timeline was measured once and is checked in as a fixture.
The other timelines are labelled synthetic, and the payoff column is explained as a
structural change. The README's numbers come straight from `npm run bench`.

## 6. Say what a simulated number means

The audience simulator's "reached N of 100" counts the simulated viewers that a
four-round sharing spread reached. It was easy to read as "watched past the opening",
which is a different number (the simulated 3-second hold). The simulator shows the two as
separate figures, the written story now uses the right one, and the studio says the
simulation illustrates assumptions rather than predicting results.

## 7. A fresh clone must pass its own tests

`npm test` passed on the development machine but failed on a fresh clone, because the
music worker loaded `playwright-core` when it was imported, and that package is only
installed with the worker's own dependencies. It now loads `playwright-core` on first
use, and CI runs the tests both before and after installing the worker's dependencies.

## 8. Rendering the demo video

The demo video is built with Remotion. Rendering in parallel browser tabs laid text out
slightly differently in each tab, so the titles flickered on every other frame. Rendering
with one tab, or re-rendering the odd frames as stills, fixed it.

## 9. Real feedback is slower than code

The informal trial with creators took longer to arrange than any feature. Every name on
the site and in the README is there with that person's consent, and each feedback card
credits only the people who said it. The numbers are self-reported, and the README says
so.

## Stale modules after a deploy (Dec 20)

**What happened.** Right after the smart-merge studio update went live, the studio's merge panel said "This tool could not load" in a browser that had visited before. Site JS was served with `max-age=300, stale-while-revalidate=86400`, so the browser reused yesterday's `merge-sources.js` and `merge-convert.js`. The new `smart-merge.js` imports exports those old copies don't have, so the module failed to load.

**Fix.** Site JS and CSS are now `public, max-age=0, must-revalidate`. Browsers still keep a copy and only re-download it when the ETag changes. Versioned files under `/vendor/` stay `immutable`. `tests/module-cache.test.mjs` guards this.
