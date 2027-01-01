<div align="center">

<img src="docs/images/hero-sticker.webp" alt="Cutline — Find the moments to cut before your Reel goes live" width="100%">

<br>

**A browser studio that turns raw clips or draft Reels into tighter edits — then asks a second agentic website for a stronger story shape, with your OK.**

<br>

[![Try it live](https://img.shields.io/badge/▶_Try_it-no_sign--in-ffd23f?style=for-the-badge&logoColor=000&labelColor=2d4bff)](https://creator-studio-pi-three.vercel.app/#guest)
[![Judge demo](https://img.shields.io/badge/Judge_demo-2_minutes-ff7eb6?style=for-the-badge&labelColor=000)](https://creator-studio-pi-three.vercel.app/judge-demo.html)
[![Smart merge](https://img.shields.io/badge/Smart_merge-raw_clips_→_1_MP4-3fbf6f?style=for-the-badge&labelColor=000)](https://creator-studio-pi-three.vercel.app/merge.html)
[![Demo video](https://img.shields.io/badge/Demo_video-YouTube-ff0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/SoaSgVOaj7A)

[![Tests](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/tests.yml)
[![CodeQL](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/codeql.yml)
![Open Agentic Web Challenge](https://img.shields.io/badge/Open_Agentic_Web_Challenge-entry-3fbf6f?style=flat-square&labelColor=000)
![Runtime](https://img.shields.io/badge/agentic--web_runtime-unmodified_SHA--256-ffd23f?style=flat-square&labelColor=000)
![Agents](https://img.shields.io/badge/agents-5_+_5_site_tools_+_1_partner-ff7eb6?style=flat-square&labelColor=000)
![Video](https://img.shields.io/badge/video_editing-runs_in_your_browser-2d4bff?style=flat-square&labelColor=000)

[**Try it**](#-try-it-in-30-seconds) ·
[**What it does**](#-what-it-does) ·
[**Agentic web**](#-the-agentic-web-part) ·
[**Architecture**](#-architecture) ·
[**The numbers**](#-the-numbers) ·
[**Early feedback**](#-early-feedback) ·
[**Status**](#-status-honest) ·
[**Run locally**](#-run-it-locally)

</div>

---

## 🎬 Watch the demo

<div align="center">

[![Cutline demo video: my edit time per Reel, from 2 to 3 hours to about 10 minutes](docs/images/video-thumbnail-story.webp)](https://youtu.be/SoaSgVOaj7A)

*Under 2 minutes. Click the card to watch on YouTube.*

</div>

## 😩 The problem

Most short videos don't fail because they're bad. They fail because **the best moment shows up too late.** In a 30-second Reel, a slow first three seconds means most people never see the payoff. Turning ten raw phone takes into one tight edit — with accurate captions, a clean opening, and music that doesn't loop — still takes way too much scrubbing.

**Cutline looks at the actual footage**, says in plain English what is slowing it down, shapes the edit against live story patterns, and leaves every decision to the creator.

## ⚡ Try it in 30 seconds

No account, no API key required.

| | |
|---|---|
| **1. Open the guest studio** | [creator-studio-pi-three.vercel.app/#guest](https://creator-studio-pi-three.vercel.app/#guest) |
| **2. Press "▶ Watch Cutline work"** | A guided run loads a sample Reel, measures it, stress-tests it on simulated viewers and builds an edit. Every number on screen is measured live in your browser, not scripted. |
| **3. Take the 2-minute judge path** | [Judge demo](https://creator-studio-pi-three.vercel.app/judge-demo.html): original Reel → **Improve the opening** → consent card → Pattern Atlas answers → the preview builds itself → approve → export. |
| **4. Merge raw takes** | [Smart merge](https://creator-studio-pi-three.vercel.app/merge.html): drop phone clips or paste a public Google Drive folder link → remove repeated lines & dead air → one MP4 out. |
| **5. New here? Take the Drip tour** | Click **Tour** in the top bar for an animated 13-stop walkthrough with **Show me** jumps to every tool and a route picker ("What should I use?"). |

## 🎛 What it does

<p align="center">
  <img src="docs/images/before-after-desk.gif" width="560" alt="Side-by-side: the original sample Reel opens on a messy desk; Cutline's edit opens on the tidy desk from the final scene">
  <br>
  <em>Before vs. after: Cutline and Pattern Atlas moved the payoff scene to the opening, rendered in your browser.</em>
</p>

<table>
<tr>
<td width="50%" valign="top">

### 🗣 Plain-English verdicts & safe cuts
Instead of a cluttered dashboard, you get sentences like *"One quiet moment deserves a look"*, with a button that jumps straight to that second. Audio energy, sound drops, scene changes and still stretches are measured locally — cuts are only suggested where the clip is **both quiet and still**, captioned speech is protected, and everything is undoable.

</td>
<td width="50%" valign="top">

<img src="creator-studio/art/preview-review.webp" alt="Cutline 01 / Timeline: plain-English editorial review card and safe-zone preview">

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/images/smart-merge-sticker.webp" alt="Smart merge: removes repeated and off-script lines across raw phone clips">

</td>
<td width="50%" valign="top">

### 🧩 Smart merge (raw clips → one take)
Drop a folder of takes (`.mp4`, `.mov`/HEVC, `.mkv`, `.webm`, `.m4v`) or paste a public Google Drive link. Whisper transcribes locally — or via optional BYOK **Groq** / **Sarvam AI** (with `<=28s` quiet-frame chunking for Sarvam) — removes only whole repeated, abandoned or off-script lines (never cuts mid-sentence), and exports one MP4 with **Fast 720p** single-decode FFmpeg.wasm.

**Real example:** 14 raw phone takes (1:54) for a launch Reel from the brand I intern for → one in-sync 81 s draft, every line kept in order (−33 s, 29%). [See it below](#-the-numbers).

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🧭 Live Story structure (`02 / 05`)
Fetches public narrative patterns **live from Pattern Atlas** (sending nothing about you), measures sound, movement and scene changes in your clip, ranks each pattern by **fit %**, plots where your beats actually land vs. the ideal beat map, and offers one-tap undoable trims or an FFmpeg payoff-first reorder.

</td>
<td width="50%" valign="top">

<img src="creator-studio/art/preview-shape.png" alt="Cutline 02 / Story structure with live Pattern Atlas fit percentages, beat map, and gap fixes">

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/images/audience-sim-sticker.webp" alt="Audience simulator: 100 to 1,000 rule-based simulated viewers with explicit disclaimer">

</td>
<td width="50%" valign="top">

### 👥 Stress-test on simulated viewers
Run **100 to 1,000** simulated viewers to spot where attention might slip, then click any node to read that persona's reaction. These are rule-based illustrations from assumed behavior — **not forecasts** of real views.

</td>
</tr>
</table>

**Also in the same studio:**

- 💬 **Verified captions (English & Hindi/Hinglish in देवनागरी)**: styled libass/JASSUB previews + burned export, optional on-device second-listen check, and shared BYOK **Groq / Sarvam** fast lane (`localStorage`-only, synced live across Smart merge & Studio).
- 🎵 **Music that doesn't loop on long Reels**: **Full songs · royalty-free** via Openverse / Jamendo, searchable by song, artist or mood (`CC BY`, `CC BY-SA`, `CC0`) with automatic licence credit, instant **30-second catalog previews**, built-in Cutline Studio beat beds, or your own audio upload. Restored session tracks stay paused until you click **Play song**, and **Remove** clears the saved draft too.
- 🖼️ **AI Cover Review (`04 / 05`)**: on-device size, brightness, contrast, shadow/highlight clipping and `9:16` / `3:4` / `1:1` crop checks, plus Gemini vision readiness review and clickable title ideas (no performance or view predictions).
- 🎥 **Camera moves**: slow zooms and glides placed on breaths and key lines, or added manually on the zoom timeline.
- 🗂️ **My Explorer**: file-explorer view for connected Instagram Professional accounts, with one folder per account and per Reel.
- 🌙 **Light & dark mode** + **animated Drip Studio Tour** (13 interactive stops with **Show me** shortcuts).
- 📚 **Batch review**: up to 50 clips per batch, processed locally.

## 📊 The numbers

The same Reel three ways: untouched, after Cutline's cut planner, and after the payoff-first Pattern Atlas reorder. The Reel is the first judge sample (`creator-studio/judge-sample.mp4`, 9.07 s; the live judge demo now uses the newer `sample-reel.mp4`), measured directly from the file: its audio is re-measured by `tests/benchmark-fixture.test.mjs` whenever ffmpeg is available, and its frame timeline (scene changes at 2.80 s and 6.30 s, motion per sample) is checked in as a fixture. Reproduce with `npm run bench`.

| Judge sample (measured) | No agent (raw Reel) | Cutline's cut planner | Pattern Atlas reorder |
|---|---|---|---|
| Length | 9.07 s | **7.87 s** (−1.20 s, 13%) | 9.07 s (reorder only, nothing cut) |
| Cuts applied | 0 | 1 (1.30–2.50 s, quiet *and* still) | 0 |
| Final (payoff) scene starts at | 6.30 s | 5.10 s | **0.00 s**\* |

\*The payoff-first pattern moves the final scene to the opening by design, so this row shows the structural change, not a measured viewer outcome.

- **Four synthetic timelines** (coding, dance, cooking, fitness) in the same benchmark trim 1.7–4.3 s each (8.5–18.8%). They are labelled synthetic in the output.
- **Real Reels:** three people who posted an edit reported trimming 2.8–6 s (≈14–23%). Self-reported, see [Early feedback](#-early-feedback).
- **Smart merge on a real brand Reel:** a Hinglish launch Reel for the brand I intern for. Measured from the files:

  | Step | Length | What happened |
  |---|---|---|
  | 14 raw phone takes | 114.4 s (1:54) | one line per take |
  | Smart merge | **81.2 s** (−33.2 s, 29%) | all 14 lines kept, in script order, in sync |
  | Final edit | 66.3 s | captions from Cutline's editor, restyled by hand; brand cards added by hand |

  Smart merge did **≈69%** of the 48 s trimmed between the raw takes and the final edit. One Reel, no audience numbers.

  <img src="docs/images/brand-merge-3step.gif" alt="Three steps: 14 raw takes in a grid, the 81 second smart merge draft, and the 66 second final edit. Faces blurred." width="640">

  *Faces blurred and audio removed for the creator's privacy.*
- **What we don't claim:** no retention or reach numbers for Reels edited with Cutline. Nothing here has been tested on real audiences yet.

## 🌐 The agentic web part

Cutline is an **agentic website**. Its assistant is a network of agents that works with the page, and it calls a **second, independent agentic website** ([Pattern Atlas](https://pattern-atlas-omega.vercel.app)).

```mermaid
sequenceDiagram
    autonumber
    actor C as Creator
    participant S as Cutline (studio_director)
    participant F as format_architect
    participant B as Action bridge + consent card
    participant P as Pattern Atlas (separate site)

    C->>S: "Give this Reel a better opening"
    S->>F: Delegate the structure question
    F->>B: Ask Pattern Atlas for a pattern
    B->>C: Shows exactly what will be sent
    C-->>B: Allow
    B->>P: Short text brief (niche, duration, goal, arc)
    P-->>F: Pattern, e.g. Mystery → Reveal
    F-->>S: Opening beat
    S-->>C: Applied to the scene boundaries measured locally
```

- **Cutline's 7 agents**: `studio_director` (front man) plus six specialists (`format_architect`, `lore_keeper`, `timeline_sync_critic`, `frame_psychologist`, `caption_localizer`, `brand_liaison`).
- **9 read-only site tools** (declared in `creator-studio/agent-manifest.json`): `get_timeline_findings`, `get_recent_reel_performance`, `get_music_brief`, `get_smart_merge_results`, `get_caption_request`, `get_brand_request`, `get_brand_reply`, `suggest_trims`, and `get_editorial_state`.
- **3 allowed peers (`closed` policy)**, listed below. Everything else is refused.
- **Pattern Atlas (ours)**: [pattern-atlas-omega.vercel.app](https://pattern-atlas-omega.vercel.app) — its own agents, manifest, and action bridge. **Story structure (`02 / 05`)** fetches public pattern definitions live with nothing about you sent; assistant requests go through the consent card and record a SHA-256 hash-chained receipt (`creator-studio/receipts.js`).
- **Lingo Bridge (someone else's site)**: [Lingo Bridge](https://lingo-bridge-271272218381.us-central1.run.app/) is another challenge entrant's localization site. In **Captions → Adapt for another audience**, or in chat, Cutline asks its published agents to adapt your caption lines into one of its 8 languages. You approve the exact lines first, Cutline refuses any other text, and nothing changes until you press **Use these captions**. Like every agentic-web partner network, its agents run in your browser on your AI service, so the lines go to that AI service.
- **Brand Desk (ours, for the other side of the deal)**: a brand and a creator each hold something the other needs and shouldn't have to hand over. The brand has its Reel numbers and rules. The creator has an unposted edit. See [the exchange below](#a-brand-and-a-creator-two-sites-two-approvals).
- **Other sites can use Cutline too.** Any agent site can ask `https://creator-studio-pi-three.vercel.app/cutline_studio` where to trim a short video. Cutline shares one read, `suggest_trims`, through its [action bridge](creator-studio/bridge/bridge-actions.js): it takes the video's length and each line's start and end time, and runs the studio's own cut planner on the gaps. It accepts numbers only, never the words or the video. The other eight tools read the visitor's own work, so they are not shared. To call it, add the origin to your `allowed_peers` and the URL to your agent's `tools`.
- **Never your footage.** Pattern Atlas is never sent your video, audio or private notes, and the assistant sees your notes only if you tick the box to share them. Cutline edits in your browser. Footage leaves it only if you choose a feature that needs it: a Google Drive link, Groq or Sarvam captions, a cover review, or publishing to Instagram ([full list](#-what-stays-on-your-device)).

<div align="center">

<img src="docs/images/agentic-web.gif" alt="Two independent agentic websites collaborating with consent" width="75%">

</div>

### A brand and a creator: two sites, two approvals

![Brand Desk's review window: the brand's audience curve above the creator's cut, with three notes ready to send](docs/images/brand-desk-review.png)

1. In **Review your cuts → Check it with the brand**, or in chat, the creator approves a **cut sheet**: the edit's length, when the product appears, and each caption line with its times. No video.
2. Brand Desk opens **in its own window, on its own site**. It holds the cut against the brand's rules there, next to the brand's audience curve. A person picks and rewords the notes, or approves the cut.
3. Cutline gets **only those notes**. It offers a trim for each one it can fix, and says which spoken lines a trim would remove.
4. The brand approves the new edit. An approval names one exact cut, so changing a time or a word afterwards makes it stale.

- **No AI model reads the cut sheet or the notes.** They travel as the runtime's private context (`sly_data`). The agents see a cut number, the decision and how many notes there are.
- **The rule check is plain code** (`brand-desk/desk.js`), so the same cut always gets the same result.
- **If the brand is somewhere else**, the creator sends a link instead. The cut sits in the part after `#`, which browsers don't send to the server, and the brand sends back a text answer to paste in.
- **What is real:** the sample desk's retention numbers come from six real Reels of one brand, which is not named. They were read by eye from Instagram's charts, so they are approximate. The rules are made up. The numbers show when viewers leave, not that Cutline keeps them.
- **What it doesn't do yet:** a desk is saved in one browser, with no accounts. Opening the review on the creator's own computer uses the desk saved there, which is the sample unless they changed it. A pasted answer is not signed, so Cutline can't prove who wrote it.

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Browser["Your browser"]
      V[(Your video)] --> A[WebAudio + Canvas analysis]
      A --> F[Findings, story fit & cut plan]
      F --> E[FFmpeg.wasm + Whisper + JASSUB]
      D[Agent runtime<br/>studio_director + 6 specialists]
      F <--> D
    end
    F -- "public patterns only (no user data)" --> PA[Pattern Atlas<br/>separate agentic site]
    D -- "text brief, with consent + receipt" --> PA
    LB[Lingo Bridge<br/>another entrant's site] -- "its published agents, after consent" --> D
    D -- "cut sheet, with consent" --> BD[Brand Desk<br/>the brand's own site]
    BD -- "notes a person approved" --> D
    D -- "chat & cover review" --> PX[Vercel serverless proxy]
    PX --> LLM[Gemini or your own key]
    E -. "Drive / Jamendo stream<br/>(not stored)" .-> REL[/api/drive-file Edge relay/]
    E -. "optional BYOK key<br/>from localStorage" .-> ASR[Groq / Sarvam AI]
    D -. optional .-> OL[Ollama on your device]
```

| Part | What it is |
|---|---|
| `creator-studio/` | The Cutline site. Plain HTML, CSS and JavaScript modules, no framework. Agent network in `cutline_studio.hocon`, manifest in `agent-manifest.json`, public A2A agent card for directories in `.well-known/agent-card.json`. |
| `pattern-atlas/` | The partner site, deployed separately, with its own `pattern_atlas.hocon`. |
| `brand-desk/` | The brand's site, deployed separately, with its own `brand_desk.hocon`. |
| `creator-studio/runtime/` | The agentic-web browser runtime, **kept byte-identical to upstream `agentic-web` `1dea725`** (SHA-256 pinned in `scripts/runtime-upstream.json`). |
| `creator-studio/api/` | Vercel functions: rate-limited AI proxy, Instagram & vault routes, and `/api/drive-file` Edge streaming relay (locked to Drive videos and Jamendo audio, zero storage). |
| `supabase/`, `batch-service/`, `music-worker/` | Optional extras: sign-in and private Reel vault, Kafka batch service, legacy Lucida music worker (no longer needed for full songs after Openverse/Jamendo). |
| `tests/` | **394** Node tests covering analysis, cuts, Smart merge, Sarvam chunking, Openverse/Jamendo library, Story fit, Cover review, Drip tour, Drive relay, consent firewall attacks, hash-chained receipts, and contract replays. |

## 🔒 What stays on your device

| Stays in your browser | Sent out |
|---|---|
| Your video and audio, unless you pick one of the options on the right | Chat messages and Cover Review image (`768px` JPEG) go to your chosen AI service (Gemini via Cutline's proxy, your own key, or local Ollama) |
| Your private notes (unless you share them with the assistant), saved drafts, and edit history | Public pattern fetch to Pattern Atlas sends nothing about you; assistant calls send a short text brief **only with your OK** |
| Captions, unless you ask to adapt them | Your caption lines go to your AI service, where Lingo Bridge's published agents adapt them, **only with your OK** |
| Your edit's timings and captions, unless you ask a brand to check them | The cut sheet goes to Brand Desk **only with your OK**, or in a link you copy and send |
| Preview, captions, and MP4 export rendering | Smart merge Drive links: Cutline reads folder names and streams the folder's videos through `/api/drive-file` (Edge relay, never stored). Openverse / Jamendo full tracks stream through the same relay |
| Optional Groq / Sarvam BYOK API keys (`localStorage`) | Audio chunks go directly from your browser to Groq or Sarvam only when you pick them |
| | Publishing to Instagram from Cutline uploads the finished MP4 to your own Cloudinary account, after you confirm |
| | Page visits are counted with Vercel Web Analytics: page path only, no cookies ([details](docs/security.md#visit-counting)) |
| | Finished videos are counted: export or merge, seconds trimmed, and whether it is this browser's first. No video, file name or visitor id ([details](docs/security.md#finished-video-counting)) |

Prefer fully local AI? Use **AI model settings → Use Ollama on this device** (see [docs/SETUP.md](docs/SETUP.md#run-the-assistant-on-this-device)).

## 💬 Early feedback

Four creators tried Cutline in a small, informal trial, and I tested it on one of my own Reels.

| Creator | What they changed | Cut / Duration | Most useful feature |
|---|---|---|---|
| @soumya._.pathak | Trimmed low-engagement footage | -6s (≈23%) · ≈20s posted | Camera spans (dance Reel) |
| @elishayew | Trimmed while clipping | -4s (≈18%) · ≈18s posted | AI personas & Instagram insights |
| @vanshimakes | Few cuts via Pattern Atlas | — | Camera spans & song suggestions |
| @aanchalgarii | Feedback (no posted edit) | — | AI personas & Instagram insights |
| @ahanrrr (entrant) | Trimmed own Reel | -2.8s (≈14%) · ≈17s posted | Simulated viewers (AI personas) |

*Self-reported and approximate, not a controlled study. Protocol for a larger, measured trial: [docs/hackathon-demo.md#creator-trial](docs/hackathon-demo.md#creator-trial). The four creators' notes are also on the live [What creators said](https://creator-studio-pi-three.vercel.app/creators.html) page.*

**What visitors asked us to improve.** Aditya, Rehaan, Vedant and Shambhavi looked at the site. These notes are from Aditya and Rehaan, paraphrased.

| Note | From | State |
|---|---|---|
| Make the interface less cluttered | Aditya | Open |
| Make the sample Reel stronger | Aditya | Changed. The sample is now a 14-second animated desk makeover instead of three title cards |
| The Instagram connection did not work | Rehaan | Rebuilt. Cutline now uses Instagram's own login instead of a third-party service. It switches on with a Meta app, and Meta must approve that app before people outside its team can connect |

**Comments on the [first demo video](https://www.youtube.com/watch?v=7L_5hzIjirI)**, word for word from three viewers: "smoothhh", "big fan yaar", "So peak".

**Who has seen it** (December 21, 2026): one LinkedIn launch post reached 827 impressions, 28 likes, 9 link clicks and 1 comment (reported by the entrant), and the first demo video had 27 views. This is reach, not people using Cutline. Visitor analytics were only turned on in late December 2026, so there is no earlier visitor count.

## 📋 Status (honest)

| Area | State |
|---|---|
| Browser analysis, cut planner, preview and MP4 export | **Live.** Runs on the visitor's device with WebAudio, Canvas and FFmpeg.wasm |
| Agent network (`studio_director` + 6 specialists) | **Live.** 9 read-only `website_*` tools, closed peer policy (`I2`); other sites can call one of them, `suggest_trims` |
| Brand Desk review | A separately deployed site. Built and tested end to end; no real brand has used it yet |
| Lingo Bridge caption adaptation | Calls a site we don't own, after a consent card showing every line; undoable |
| Pattern Atlas partner call + consent card | **Live** on a separately deployed site; hash-chained SHA-256 receipts (`I5`) |
| Runtime conformance | **Verified.** 39/39 runtime files identical in all three sites and match upstream `agentic-web 1dea725` by SHA-256 (`I1`) |
| Smart merge (`/merge.html` & Studio) | **Live.** Folder/file/Drive link in, `.mov`/HEVC fallback, Whisper or BYOK Groq/Sarvam (`<=28s` Sarvam chunking), Fast 720p single-decode export |
| Verified Hindi/Hinglish & English captions | **Live.** Devanagari support, libass/JASSUB styling, optional 313 MB second-listen or shared BYOK fast lane |
| Story structure (`02 / 05`) | **Live.** Live Pattern Atlas fetch, measured fit %, beat map, gap fixes, undoable trims & payoff-first reorder |
| Background music | **Live.** Openverse / Jamendo royalty-free full-length tracks (`CC BY`, `CC BY-SA`, `CC0`) with credit, instant 30s previews, Studio beds, own upload; restored tracks stay paused until enabled |
| AI Cover Review (`04 / 05`) | **Live.** On-device crop/contrast checks + Gemini vision readiness score & clickable title ideas |
| My Explorer & Drip Studio tour | **Live.** Account/Reel folder explorer, dark mode, 13-stop animated tour with **Show me** jumps |
| Verification & tests | **394/394 passing** (`npm test`), `npm run verify` (`I1–I6`, 217 first-party files clean), CodeQL on every push |
| Benchmark | 1 measured Reel + 4 synthetic timelines, each row labelled (`npm run bench`) |
| Free AI chat | Daily per-visitor, per-minute and global limits ([docs/security.md](docs/security.md)); shared Supabase counter optional |
| Home page claim (9 takes, one 55-second video) | Lengths **measured** from the files, the 3 minutes is the maker's estimate; sums and limits on [`/check.html`](https://creator-studio-pi-three.vercel.app/check.html) |
| Creator trial | 5 people, informal and self-reported; protocol written ([docs/hackathon-demo.md#creator-trial](docs/hackathon-demo.md#creator-trial)) |
| Simulated viewers | Rule-based illustrations, **not** predictions |
| Batch service, legacy Lucida worker, private vault | Optional extras, not part of the judge path |

**Limitations.** Cuts are heuristics from audio and motion, not judgement about content. Pattern Atlas holds a small, curated pattern library. No claim here is about real-audience retention or reach of edited Reels. Lessons from building it are in the [build friction log](docs/friction-log.md).

## ✅ Built to the rules

- `creator-studio/runtime/`, `pattern-atlas/runtime/` and `brand-desk/runtime/` are **byte-identical** to [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web). `npm run verify` checks every file's SHA-256 against the upstream commit pinned in `scripts/runtime-upstream.json`; after syncing from upstream, re-pin with `node scripts/pin-runtime.mjs ../agentic-web`.
- Every agent lists the `website_*` tools it calls; `I3` runs adversarial tests against the consent firewall; `I4` audits all 217 first-party files for CSP, `nosniff`, and unsafe patterns; `I5` verifies hash-chained receipts.
- All three networks pass the official check:

```sh
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs creator-studio/cutline_studio.hocon --manifest creator-studio/agent-manifest.json --check
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs pattern-atlas/pattern_atlas.hocon --manifest pattern-atlas/agent-manifest.json --check
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs brand-desk/brand_desk.hocon --manifest brand-desk/agent-manifest.json --check
```

- No demo mode and no fixture data in the judge path: the sample Reel is measured live in your browser.

## 🚀 Run it locally

```sh
git clone https://github.com/cognizant-ai-labs/agentic-web.git
git clone https://github.com/TheDoomBoy-jab/cutline.git
cd cutline
npm test                 # 394 unit, invariant, FFmpeg & contract replay tests
npm run verify           # invariants I1–I6: upstream runtime pin, consent, CSP & receipts
npm run bench            # cut planner + Pattern Atlas reorder on judge sample + 4 synthetic timelines
npm run dev              # Cutline at http://127.0.0.1:8088/
npm run dev:atlas        # Pattern Atlas at http://127.0.0.1:8089/ (second terminal)
```

`npm run dev` uses the `agentify-website` skill from a sibling checkout of [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (`../agentic-web`). AI model keys and server settings are documented in [`creator-studio/.env.example`](creator-studio/.env.example).

## 📚 More docs

- [Setup and operations guide](docs/SETUP.md) — Instagram connection, publishing, batch review, vault, and Ollama
- [Smart merge](docs/smart-merge.md) — turning raw phone takes into one MP4
- [Captions](docs/captions.md) — verified English and Hindi/Hinglish captions
- [Cut accuracy test](docs/cut-accuracy.md) — how to compare Cutline's cuts with a person's (no score yet)
- [Security](docs/security.md) — rate limits, CSP, relay restrictions, and BYOK handling
- [Creator AI](docs/creator-ai.md)
- [Build friction log](docs/friction-log.md) — what went wrong while building Cutline and how it was fixed
- [Hackathon demo notes](docs/hackathon-demo.md) — walkthrough script, judge links, and creator trial protocol
- [V1 status](docs/V1-STATUS.md) · [Product roadmap status](docs/PRODUCT-ROADMAP-STATUS.md) · [Instagram setup](docs/INSTAGRAM-SETUP.md)

## ⚖️ Guardrails

Measurements are heuristics, not retention predictions. Simulated viewers illustrate assumptions, not real audiences. Safe zones are adjustable previews, not official Instagram specifications. Sample footage and artwork are original or properly licensed.

<div align="center">

<br>

**Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).**

[Try Cutline](https://creator-studio-pi-three.vercel.app/#guest) · [Smart merge](https://creator-studio-pi-three.vercel.app/merge.html) · [Pattern Atlas](https://pattern-atlas-omega.vercel.app) · [Watch the demo](https://youtu.be/SoaSgVOaj7A)

</div>
