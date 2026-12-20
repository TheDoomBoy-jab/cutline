<div align="center">

<img src="docs/images/hero.png" alt="Cutline: find the moments to cut before your Reel goes live" width="100%">

<br>

**A browser studio that finds the slow moments in your Reel, then asks a second agentic website for a stronger opening, with your OK.**

<br>

[![Try it live](https://img.shields.io/badge/▶_Try_it-no_sign--in-ff6a2b?style=for-the-badge)](https://creator-studio-pi-three.vercel.app/#guest)
[![Judge demo](https://img.shields.io/badge/Judge_demo-2_minutes-252044?style=for-the-badge)](https://creator-studio-pi-three.vercel.app/judge-demo.html)
[![Demo video](https://img.shields.io/badge/Demo_video-YouTube-ff0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/7L_5hzIjirI)

[![Tests](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/tests.yml)
[![CodeQL](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/TheDoomBoy-jab/cutline/actions/workflows/codeql.yml)
![Open Agentic Web Challenge](https://img.shields.io/badge/Open_Agentic_Web_Challenge-entry-addfc6?style=flat-square&labelColor=252044)
![Runtime](https://img.shields.io/badge/agentic--web_runtime-unmodified-ffcd64?style=flat-square&labelColor=252044)
![Agents](https://img.shields.io/badge/agents-5_+_4_site_tools_+_1_partner-f6b4d7?style=flat-square&labelColor=252044)
![Video](https://img.shields.io/badge/your_video-stays_in_your_browser-addfc6?style=flat-square&labelColor=252044)

[**Try it**](#-try-it-in-30-seconds) ·
[**Features**](#-what-it-does) ·
[**Agentic web**](#-the-agentic-web-part) ·
[**Architecture**](#-architecture) ·
[**The numbers**](#-the-numbers) ·
[**Early feedback**](#-early-feedback) ·
[**Status**](#-status-honest) ·
[**Run it locally**](#-run-it-locally)

</div>

---

## 🎬 Watch the demo

<div align="center">

[![Cutline demo video](docs/images/video-thumbnail.png)](https://youtu.be/7L_5hzIjirI)

*96 seconds. Click the image to watch on YouTube.*

</div>

## 😩 The problem

Most short videos don't fail because they're bad. They fail because **the best moment shows up too late.** In a 30-second Reel, a slow first three seconds means most people never see the payoff. Creators know it, but finding the dead air and deciding what to show first still means a lot of scrubbing and guessing.

**Cutline looks at the actual footage**, says in plain English what is slowing it down, helps fix it, and leaves every decision to the creator.

## 📊 The numbers

The same Reel three ways: untouched, after Cutline's cut planner, and after the Pattern Atlas reorder used in the judge demo. The Reel is the judge sample (`creator-studio/judge-sample.mp4`, 9.07 s), measured from the file: its audio is re-measured by `tests/benchmark-fixture.test.mjs` whenever ffmpeg is available, and its frame timeline (scene changes at 2.80 s and 6.30 s, motion per sample) was measured once and is checked in as a fixture. Reproduce with `npm run bench`.

| Judge sample (measured) | No agent (raw Reel) | Cutline's cut planner | Pattern Atlas reorder |
|---|---|---|---|
| Length | 9.07 s | **7.87 s** (−1.20 s, 13%) | 9.07 s (reorder only, nothing cut) |
| Cuts applied | 0 | 1 (1.30–2.50 s, quiet *and* still) | 0 |
| Final (payoff) scene starts at | 6.30 s | 5.10 s | **0.00 s**\* |

\*The payoff-first pattern moves the final scene to the opening by design, so this row shows the structural change, not a measured viewer outcome.

- **Four synthetic timelines** (coding, dance, cooking, fitness) in the same benchmark trim 1.7–4.3 s each (8.5–18.8%). They are labelled synthetic in the output.
- **Real Reels:** three people who posted an edit reported trimming 2.8–6 s (≈14–23%). Self-reported, see [Early feedback](#-early-feedback).
- **What we don't claim:** no retention or reach numbers. Nothing here has been tested on real audiences yet.

## ⚡ Try it in 30 seconds

No account, no API key.

| | |
|---|---|
| **1. Open the guest studio** | [creator-studio-pi-three.vercel.app/#guest](https://creator-studio-pi-three.vercel.app/#guest) |
| **2. Press "▶ Watch Cutline work"** | A guided run loads a sample Reel, measures it, stress-tests it on simulated viewers and builds an edit. It presses the same buttons a creator would, and every number on screen is measured, not scripted. |
| **3. Or take the 2-minute judge path** | [Judge demo](https://creator-studio-pi-three.vercel.app/judge-demo.html): original Reel → **Improve the opening** → consent card → Pattern Atlas answers → preview → approve → export. |
| **4. Or bring your own Reel** | Choose **Load a video**. Analysis runs in your browser. |

## 🎛 What it does

<p align="center">
  <img src="docs/images/before-after.gif" width="560" alt="Side-by-side: the original sample Reel opens on 'The problem'; Cutline's edit opens on the payoff scene 'A clear desk'">
  <br>
  <em>Before vs. after: Cutline and Pattern Atlas moved the payoff scene to the opening, rendered in your browser.</em>
</p>

<table>
<tr>
<td width="50%" valign="top">

### 🗣 Plain-English verdicts
Instead of a dashboard, you get a sentence such as *"One quiet moment deserves a look"*, with a button that jumps to the exact moment.

</td>
<td width="50%" valign="top">

<img src="docs/images/studio-verdict.png" alt="Cutline's plain-English review of a Reel">

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/images/studio-cuts.png" alt="Review your cuts: a timeline of movement and quiet moments">

</td>
<td width="50%" valign="top">

### ✂️ Cuts you can trust
Audio energy, sound drops, scene changes and still stretches are measured in the browser. Cutline suggests cuts only where the video is **both quiet and still**, protects captioned speech, and lets you undo anything.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 👥 Stress-test on simulated viewers
Run **100 to 1,000** simulated viewers to see where attention might drop, then click any node to hear that persona's reaction. These are illustrative simulations from simple rules, **not predictions** of real performance.

</td>
<td width="50%" valign="top">

<img src="docs/images/audience-simulator.png" alt="Audience simulator: a network of simulated viewers">

</td>
</tr>
</table>

**And more, all in the same studio:**

- 🎥 **Camera moves**: punch-ins and glides planned on breaths and key lines, like a human editor
- 🎵 **Music that fits**: suggestions matched to your pacing, mixed under your voice
- 💬 **Captions and cover frames**: draft English or Hindi + English captions, cover lab for 9:16, 3:4 and 1:1
- 📚 **Batch review**: up to 50 clips per batch, processed on the device
- 📸 **Instagram in one place**: connect a Professional account to see Reels and insights together
- 📦 **MP4 export**: rendered in the browser with FFmpeg.wasm after you approve the edit

## 🌐 The agentic web part

Cutline is an **agentic website**. Its assistant is a network of agents that works with the page, and it can call a **second, independent agentic website**.

<div align="center">

<img src="docs/images/agent-network.png" alt="The live agent network: visitor, director, four specialists, site tools and Pattern Atlas" width="90%">

*The live agent map above the chat. Nodes light up as agents work, and the partner call is counted.*

</div>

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

- **Cutline's agents**: a `studio_director` front man plus four specialists (`format_architect`, `lore_keeper`, `timeline_sync_critic`, `frame_psychologist`). They call the site's own tools: timeline findings, recent reel performance, music brief, smart-merge results and editorial state.
- **Pattern Atlas**: a separately deployed agentic site with its own agents, manifest and action bridge. It exposes a public library of narrative patterns (Mystery → Reveal, Before → After, Constraint Sprint) at [pattern-atlas-omega.vercel.app](https://pattern-atlas-omega.vercel.app).
- **Consent first.** Before anything leaves, a card shows the entire request. Only configured public categories and a duration are accepted. A peer receipt records what was shared.
- **Never your footage.** The video, private notes and history are excluded.

<div align="center">

<img src="docs/images/agentic-web.gif" alt="Short clip from the demo: two websites, one edit" width="75%">

</div>

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Browser["Your browser"]
      V[(Your video)] --> A[WebAudio + Canvas analysis]
      A --> F[Findings and cut plan]
      F --> E[FFmpeg.wasm preview and export]
      D[Agent runtime<br/>studio_director + 4 specialists]
      F <--> D
    end
    D -- "text only, with consent" --> PA[Pattern Atlas<br/>separate agentic site]
    D -- "chat messages" --> PX[Server proxy on Vercel]
    PX --> LLM[Gemini or your own key]
    D -. optional .-> OL[Ollama on your device]
```

| Part | What it is |
|---|---|
| `creator-studio/` | The Cutline site. Plain HTML, CSS and JavaScript modules, no framework. Agent network in `cutline_studio.hocon`, manifest in `agent-manifest.json`. |
| `pattern-atlas/` | The partner site, deployed separately, with its own `pattern_atlas.hocon`. |
| `creator-studio/runtime/` | The agentic-web browser runtime, **kept byte-identical to the reference**. Cutline-specific behaviour lives in site files such as `agent-deck.js` and `chat-polish.js`. |
| `creator-studio/api/` | Small serverless functions on Vercel: the AI proxy (so no API key reaches the browser), Instagram and vault routes. |
| `supabase/`, `batch-service/`, `music-worker/` | Optional: sign-in and private Reel vault, a Kafka batch service, a music worker. |
| `tests/` | Node test suite for the analyzer, cut planner, AI settings, agent integration and more. |

## 🔒 What stays on your device

| Stays in your browser | Sent out |
|---|---|
| Your video and its analysis | Chat messages go to your chosen AI service (Gemini through Cutline's proxy, your own key, or local Ollama) |
| Your private notes and history | With your OK, a short text brief goes to Pattern Atlas |
| Preview and export rendering | Smart merge with a Drive link: Cutline's server reads the folder's file names and streams selected files through a same-origin Edge relay (`/api/drive-file`) without storing them. Royalty-free full-length Jamendo tracks (found via Openverse) stream through the same relay. Optional Groq / Sarvam BYOK speech keys stay in browser `localStorage` and are sent straight to the provider you chose. |
| Smart-merge transcripts and takes | Nothing else |

Prefer fully local? Use **AI model settings → Use Ollama on this device** (see the [setup guide](docs/SETUP.md#run-the-assistant-on-this-device)).

## 💬 Early feedback

Four creators tried Cutline in a small, informal trial, and I tested it on one of my own Reels.

| Creator | What they changed | Cut / Duration | Most useful feature |
|---|---|---|---|
| @soumya._.pathak | Trimmed low-engagement footage | -6s (≈23%) · ≈20s posted | Camera spans (dance Reel) |
| @elishayew | Trimmed while clipping | -4s (≈18%) · ≈18s posted | AI personas & Instagram insights |
| @vanshimakes | Few cuts via Pattern Atlas | — | Camera spans & song suggestions |
| @aanchalgarii | Feedback (no posted edit) | — | AI personas & Instagram insights |
| @ahanrrr (entrant) | Trimmed own Reel | -2.8s (≈14%) · ≈17s posted | Simulated viewers (AI personas) |

*Self-reported and approximate, not a controlled study. Protocol for the larger, measured trial: [docs/hackathon-demo.md#creator-trial](docs/hackathon-demo.md#creator-trial). The four creators' results are also in the "What creators said" section of the [live site](https://creator-studio-pi-three.vercel.app/#guest).*

## 📋 Status (honest)

| Area | State |
|---|---|
| Browser analysis, cut planner, preview and MP4 export | **Live.** Runs on the visitor's device with WebAudio, Canvas and FFmpeg.wasm |
| Agent network (`studio_director` + 4 specialists) | **Live.** Every agent lists its `website_*` tools; both networks pass `build_network.mjs --check` |
| Pattern Atlas partner call with consent card | **Live** on a separately deployed site; the agentic-web Stage 1 page check passes on the live URL |
| Runtime conformance | `runtime/` byte-identical to agentic-web, SHA-256 pinned in `scripts/runtime-upstream.json` (`npm run verify`, I1–I6) |
| Smart merge (studio: **Many raw clips → one take**; also `/merge.html`) | **Live.** Folder, file or public Drive link in; on-device Whisper or optional BYOK Groq/Sarvam (with `<=28s` chunking for Sarvam) transcribes, an AI editor pass removes only whole repeated, abandoned or off-script lines (built-in rules if it's off), and no kept word is ever cut; one MP4 out. See [docs/smart-merge.md](docs/smart-merge.md) |
| Story structure (`02 / 05`) | **Live.** Fetches patterns live from Pattern Atlas, measures clip energy/scene changes in the browser, ranks fit %, shows beat gaps, and applies undoable trims or FFmpeg payoff-first reorders |
| Background music | **Live.** Royalty-free full-length tracks from Openverse / Jamendo (`CC BY`, `CC BY-SA`, `CC0`) with licence credit, plus instant 30-second catalog previews, built-in Studio beds, or your own audio upload |
| AI Cover Review (`04 / 05`) | **Live.** On-device size/contrast/crop checks plus Gemini vision readiness review and clickable title ideas (no performance or view predictions) |
| Studio tour | **Live.** Animated 13-stop walkthrough with Drip, **Show me** shortcuts, and tool route picker |
| Tests | 305 passing (`npm test`), CodeQL on every push |
| Benchmark | 1 measured Reel + 4 synthetic timelines, each row labelled |
| Free AI chat | Daily per-visitor, per-minute and global limits ([docs/security.md](docs/security.md)). The shared Supabase counter is optional; without it, counts are per server instance |
| Creator trial | 5 people, informal and self-reported. The protocol for a measured trial is written ([docs/hackathon-demo.md](docs/hackathon-demo.md#creator-trial)) but not run yet |
| Simulated viewers | Rule-based illustrations, **not** predictions |
| Batch service, music worker, private vault | Optional extras, not part of the judge path |

**Limitations.** Cuts are heuristics from audio and motion, not judgement about content. Pattern Atlas holds a small, curated pattern library. No claim here is about real-audience retention or reach. Lessons from building it are in the [build friction log](docs/friction-log.md).

## ✅ Built to the rules

- `creator-studio/runtime/` and `pattern-atlas/runtime/` are **byte-identical** to [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web). `npm run verify` checks every file's SHA-256 against the upstream commit pinned in `scripts/runtime-upstream.json`; after syncing runtime from upstream, re-pin with `node scripts/pin-runtime.mjs ../agentic-web`.
- Every agent lists the `website_*` tools it calls.
- Both networks pass the official check:

```sh
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs creator-studio/cutline_studio.hocon --manifest creator-studio/agent-manifest.json --check
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs pattern-atlas/pattern_atlas.hocon --manifest pattern-atlas/agent-manifest.json --check
```

- No demo mode and no fixture data in the judge path: the sample Reel is measured live in your browser.

## 🚀 Run it locally

```sh
git clone https://github.com/cognizant-ai-labs/agentic-web.git
git clone https://github.com/TheDoomBoy-jab/cutline.git
cd cutline
npm test                 # unit, invariant & contract replay tests
npm run verify           # invariants I1-I6: runtime matches pinned upstream agentic-web, security audit
npm run bench            # cut planner + Pattern Atlas reorder on the judge sample (measured) and 4 synthetic timelines
npm run dev              # Cutline at http://127.0.0.1:8088/
npm run dev:atlas        # Pattern Atlas at http://127.0.0.1:8089/ (second terminal)
```

`npm run dev` uses the `agentify-website` skill from a sibling checkout of [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (`../agentic-web`). AI model keys and server settings are documented in [`creator-studio/.env.example`](creator-studio/.env.example).

## 📚 More docs

- [Setup and operations guide](docs/SETUP.md): Instagram connection, publishing, batch review and the Kafka service, the private Reel vault, running the assistant on-device
- [Smart merge](docs/smart-merge.md): turning a folder of raw takes into one video, and what the delivery cues do and don't measure
- [Build friction log](docs/friction-log.md): what went wrong while building Cutline and how it was fixed
- [Hackathon demo notes](docs/hackathon-demo.md): walkthrough script, judge links, creator trial protocol
- [V1 status](docs/V1-STATUS.md) and [product roadmap status](docs/PRODUCT-ROADMAP-STATUS.md)
- [Instagram account tracking](docs/INSTAGRAM-ACCOUNT-TRACKING.md)

## ⚖️ Guardrails

Measurements are heuristics, not retention predictions. Simulated viewers illustrate assumptions, not real audiences. Safe zones are adjustable previews, not official Instagram specifications. Sample footage and artwork are original or properly licensed. Demo-video music: *Dynamic Glitch* by the Mountain, via Pixabay.

<div align="center">

<br>

**Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).**

[Try Cutline](https://creator-studio-pi-three.vercel.app/#guest) · [Pattern Atlas](https://pattern-atlas-omega.vercel.app) · [Watch the demo](https://youtu.be/7L_5hzIjirI)

</div>
