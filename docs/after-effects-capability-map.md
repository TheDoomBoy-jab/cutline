# Cutline motion graphics capability map

Cutline is a Reel editor with an After Effects handoff, not an After Effects replacement. The status below refers to the code currently shipped in this repository.

| After Effects style task | Cutline status | Current path or next implementation |
| --- | --- | --- |
| Trim, reorder, pace, and speed footage | In Cutline | Select cuts, preview, adjust speed, export MP4. |
| Voice and background music mix | In Cutline | Add an eligible Audius track, a built-in bed, or an uploaded audio file; adjust both volume levels. Spotify tracks are reference-only. |
| Audio waveform and beat timing | In Cutline | Inspect audio energy and beat markers to guide edits. |
| Caption generation and text timing | In Cutline | Generate, correct, style, and burn captions; export timed editable text to After Effects. |
| Logo overlays and cover framing | In Cutline | Add a brand logo and review Reels/profile crop. |
| Simple animated punch-ins | In Cutline | Camera-angle zooms on selected spans and the exported MP4. |
| Layered compositions | After Effects handoff | JSX builds a composition with the edited Reel, an optional opening image/video layer, and timed caption layers. |
| Text position, scale, and opacity keyframes | After Effects handoff | JSX adds caption position animation and optional opening plate scale/fade keyframes. Further refinement happens in After Effects. |
| Inspect an existing `.aep` template | Local CLI | `scripts/motion-template.py` lists compositions and footage slots. |
| Relink a template's footage | Local CLI | Replace selected footage references in a **new** binary `.aep` file, then reopen it to verify the references. |
| Generate replacement art from an AI provider | Local CLI | Supply a local provider adapter for image/video generation; the included image adapter uses an OpenAI-compatible endpoint. |
| Detailed keyframe timeline and graph editor | Planned | Editable curves, easing, and per-property keyframes in a browser composition model. |
| Masks, mattes, rotoscoping, and background removal | Planned | Needs dedicated subject segmentation and mask editing/rendering. |
| 2D motion tracking and stabilization | Planned | Needs tracking data, failure review, and an export renderer. |
| Shape layers, paths, and vector animation | Planned | Needs a layer editor and vector renderer. |
| Color grading, effects, and presets | Planned | Needs effect nodes, preview parity, and deterministic export. |
| 3D layers, cameras, lights, and camera tracking | Planned | Needs a 3D compositor and significantly more compute. |
| Particles, simulations, and content-aware object removal | Planned | Needs separate rendering or model pipelines and quality review. |
| Expressions, parenting, and reusable motion templates | Planned | Needs a safe expression system and full composition dependency model. |
| Render queue, multiple outputs, and MOGRT export | Planned | Needs background render jobs and Adobe-compatible template packaging. |

The practical next milestone is an editable **2D composition timeline** with layers, keyframes, easing, text/shape presets, audio-reactive motion, and a reliable MP4 renderer. That would cover the motion-graphics jobs most Reel creators need while preserving the current After Effects handoff for advanced work.

Adobe references: [animation basics](https://helpx.adobe.com/after-effects/desktop/animate-in-after-effects/animation-basics/animation-basics.html), [text animation](https://helpx.adobe.com/after-effects/desktop/animating-text/text-animation/animating-text.html), [masks and paths](https://helpx.adobe.com/after-effects/desktop/animate-in-after-effects/animate-shape-paths-and-masks/animating-shape-paths-masks.html), [motion graphics templates](https://helpx.adobe.com/after-effects/using/editable-text-templates.html).
