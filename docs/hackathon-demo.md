# Cutline hackathon demo

Start at [Try a sample Reel](https://creator-studio-pi-three.vercel.app/judge-demo.html). The demo uses original illustrated cards and synthetic speech. The submission narration should be recorded by the entrant.

## Record a 100-second walkthrough

- **0:00–0:12** Play the original opening. Say “This Reel makes people wait six seconds to see the result. Cutline helps creators decide what to show first.”
- **0:12–0:35** Select **Improve the opening**, read the consent prompt, and ask Pattern Atlas. Say “Pattern Atlas is a separate website. Cutline reads its public patterns through the action bridge. My video stays here.”
- **0:35–0:55** Open the live peer receipt. Point to the returned opening beat and Cutline’s plan to move the final scene to the opening. Explain that Cutline measured the scene boundaries in the browser and took the opening beat from Pattern Atlas.
- **0:55–1:25** Build the preview and compare the two openings with sound. Approve the edit, then export it.
- **1:25–1:40** Play the downloaded MP4. End with “Creators can hear and see the change before they use it.” Show the public demo URL.

Record a real browser run and use the resulting MP4. If you trim wait time in the walkthrough, label it. Include a screenshot of the peer receipt and one of the edited preview. The [Devpost rules](https://cognizant-agenticweb.devpost.com/rules) specify a public YouTube video under two minutes showing the entrant explaining the running site.

## Creator trial

Recruit three consenting creators. Give each two similarly difficult clips they have permission to edit. Ask them to export a usable Reel in their usual editor for one clip and in Cutline for the other. Alternate which tool goes first across participants. For each attempt, start timing when the file is loaded and stop when the participant accepts a playable export. Record incomplete attempts and why. Let participants decide which edits to keep.

Record one row for each attempt using [the trial sheet](creator-trial.csv). Keep participant IDs anonymous. Report each paired time difference and the number of completed attempts. Ask which suggestions they kept, which changes they corrected, and whether they would use the tool again. Use the results as early evidence from a small trial. Report reach separately only if measured.

## Submission copy

Cutline is a browser studio for reviewing short videos before publishing. In the demo, Cutline asks Pattern Atlas, a separate agentic website, for public narrative patterns through its action bridge. Cutline applies the returned opening beat to scene boundaries it measures locally, renders a preview in the browser, and lets the creator approve and download the edit. The public sample requires no sign-in or model key.

## Judge quick links

- Public sample, no sign-in or key: `/judge-demo.html`
- Full studio as a guest, no sign-in: `/#guest` (editor, simulated viewers, live agent network map, assistant)
- Agent network: `/cutline_studio.network.json`, manifest `/agent-manifest.json`, bridge `/bridge/action-bridge.html`
- Partner site: Pattern Atlas, `https://pattern-atlas-omega.vercel.app/`

## Conformance check

From a checkout next to `cognizant-ai-labs/agentic-web`:

```sh
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs creator-studio/cutline_studio.hocon --manifest creator-studio/agent-manifest.json --check
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs pattern-atlas/pattern_atlas.hocon --manifest pattern-atlas/agent-manifest.json --check
```

Both must print `OK`. Re-run them whenever the reference repository changes.
