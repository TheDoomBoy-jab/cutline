# Cut accuracy test

This test asks one question: **does Cutline cut what a person would cut?** No score is published yet. It needs real videos, marked by people who did not build Cutline.

## Mark the videos

1. Open `/cut-test.html` on the site (locally: `python3 -m http.server --directory creator-studio`, then `http://localhost:8000/cut-test.html`).
2. Choose **Separate videos** to test the studio's trimmer, or **Raw takes of one Reel** to test the merger.
3. Mark what you would cut and lock it. Cutline's cuts stay hidden until then, so they can't influence you.
4. Cutline cuts the same videos with its default settings. Download the result.

The videos stay in the browser. When the merger's editor pass is on, it sends the spoken words, never the audio or video, to Cutline's AI, as it does in the studio. The result file holds cut times, a nickname and scores. It has no footage, words or file names.

## Which videos to use

- At least 15 videos for each tool, all from before any cuts, with different speakers, languages and rooms.
- Choose them before seeing how Cutline does, and report every one. Don't drop the bad ones.
- Don't tune the cutting code on these videos. If you do, collect new ones for the next score.
- Ask a second person to mark a few of them. Two people never agree fully, and their agreement shows how high a score can reasonably go.

## Score them

```sh
npm run accuracy -- results/          # a table and the longest mistakes
npm run accuracy -- results/ --json   # everything
```

| Number | Meaning |
|---|---|
| Person's cuts Cutline made | Of the seconds the person cut, the share Cutline cut too (recall) |
| Cutline's cuts the person made | Of the seconds Cutline cut, the share the person cut too (precision) |
| Match | The two combined (F1). Cutting everything or nothing scores badly |
| The same if Cutline cut at random | The precision random cuts would get. A useful score is well above it |

- Time within 0.25 s of an edge the person marked is not scored, because nobody marks to the exact frame. The report also gives the match without this allowance.
- The 95% range comes from resampling whole videos, and is shown from 5 videos up.
- If two people mark one video, it still counts once.
- Files from people who helped build Cutline, or had seen its cuts, are left out.

## What it does not test

It covers which parts are removed. It does not cover reordering, captions, camera moves or music, or whether a tighter video performs better.
