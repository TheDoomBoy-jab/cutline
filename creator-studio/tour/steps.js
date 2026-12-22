// What the studio tour says, one entry per stop. Plain data so tests can
// check it without a browser. `target` is where "Show me" takes you:
//   stage - the studio tab to open first (01-05 buttons in .steps)
//   hash  - a section link handled by section-nav.js
//   sel   - the element to scroll to; `open` opens it if it is a <details>
//   href  - another page
// `guide` is Drip's pose and spot in the 480 x 300 picture.
export const STEPS = [
  {
    id: 'welcome', kicker: 'Start here', title: 'Your studio, piece by piece', mark: 'piece by piece',
    what: 'Cutline helps you find the slow parts of a Reel and fix them before you post. It has five parts, from raw clips to what happened after you posted.',
    how: ['Use Next or the arrow keys to see each tool.', 'Press "Show me" on any stop to jump straight to it.', 'The last stop helps you pick what to use.'],
    when: 'You can skip now and replay the tour from the Tour button at the top.',
    guide: {pose: 'hello', x: 4, y: 188, s: 0.46}
  },
  {
    id: 'merge', kicker: '01 Start', title: 'Smart merge', mark: 'merge',
    what: 'Turns a pile of raw clips into one clean video. It keeps the best take of each line and drops retakes, false starts and long pauses. It never cuts words out of a line you kept.',
    how: ['Switch "Start with" to Many raw clips.', 'Add the clips, a folder or a public Google Drive folder link.', 'Check the plan, then open the merged video in the studio.'],
    when: 'You filmed several takes or short clips and want one video.',
    target: {hash: '#merge'},
    guide: {pose: 'snip', x: 0, y: 190, s: 0.46}
  },
  {
    id: 'timeline', kicker: '02 Edit', title: 'Timeline', mark: 'Timeline',
    what: 'Your first look. Cutline measures sound and picture and marks where attention may slip: a silent start, the same shot for a while, or no sound.',
    how: ['Load a video at the top of the studio.', 'Press Review video.', 'Read the Findings next to the player and tap one to jump there.'],
    when: 'Every time. It is the first step for any finished video.',
    target: {stage: 'timeline', sel: '#timeline'},
    guide: {pose: 'point', x: 2, y: 188, s: 0.44}
  },
  {
    id: 'cuts', kicker: '02 Edit', title: 'Review your cuts', mark: 'cuts',
    what: 'The editor that appears after Review video. Five steps: watch, trim the slow parts, start stronger, add extras, download.',
    how: ['Watch the coloured bar: red means no sound, amber means the same shot.', 'Keep or skip each suggested cut. Nothing is cut while someone is speaking.', 'Download when it feels right. Steps 3 and 4 are optional.'],
    when: 'You have a finished video and want it tighter.',
    target: {stage: 'timeline', sel: '.editor', fallback: '#timeline'},
    guide: {pose: 'snip', x: 0, y: 190, s: 0.46}
  },
  {
    id: 'captions', kicker: '02 Edit', title: 'Captions', mark: 'Captions',
    what: 'Writes captions on your device, then listens a second time and highlights any word it is unsure of. Hindi and Hinglish come out in देवनागरी.',
    how: ['In Review your cuts, open "Captions, logo and post text".', 'Press Make captions and fix any highlighted word.', 'Pick a look and drag the captions where you want them.'],
    when: 'Most people watch muted, so use it on almost every Reel with talking.',
    target: {stage: 'timeline', sel: '.editor details.finish', open: true, fallback: '#timeline'},
    guide: {pose: 'point', x: 2, y: 188, s: 0.44}
  },
  {
    id: 'music', kicker: '02 Edit', title: 'Music', mark: 'Music',
    what: 'Suggests songs that fit your pace and captions, then lets you pick the exact part of the song and hear it under your Reel.',
    how: ['In Review your cuts, open "Background music".', 'Press "Suggest songs for my video" or search for a song.', 'Slide the window to the part you like and set the volume.'],
    when: 'Your video has no music yet, or you want to try a different mood.',
    target: {stage: 'timeline', sel: '.editor details.music-panel', open: true, fallback: '#timeline'},
    guide: {pose: 'tada', x: 2, y: 186, s: 0.44}
  },
  {
    id: 'story', kicker: '03 Shape', title: 'Story structure', mark: 'Story',
    what: 'Reads where your clip\u2019s real moments land, finds the story pattern it is closest to, and shows the gaps. It can also build a payoff-first version.',
    how: ['Review your video in the Timeline first.', 'Open tab 02 / Story structure.', 'Read "What to fix" and apply the trims you agree with.'],
    when: 'The video feels flat or the best moment comes too late.',
    target: {stage: 'format', sel: '#format'},
    guide: {pose: 'think', x: 0, y: 186, s: 0.44}
  },
  {
    id: 'lore', kicker: '03 Shape', title: 'Series notes', mark: 'Series',
    what: 'A private notebook for a series: your niche, this video\u2019s goal, recurring props, past episodes and open questions. It turns them into a continuity checklist.',
    how: ['Open tab 03 / Series notes.', 'Write your niche, goal and notes.', 'Tick the checklist before you post.'],
    when: 'You make episodes or recurring bits and want them to line up.',
    target: {stage: 'lore', sel: '#lore'},
    guide: {pose: 'think', x: 0, y: 186, s: 0.44}
  },
  {
    id: 'cover', kicker: '04 Publish', title: 'Cover with AI review', mark: 'Cover',
    what: 'Previews your cover in the Reel, grid and square crops, and an AI review tells you what works, what to fix and title ideas.',
    how: ['Pause on a good frame and press Grab current frame, or load an image.', 'Check the 9:16, 3:4 and 1:1 crops.', 'Read the AI review and try a fix.'],
    when: 'Right before posting, so the first impression on your grid is clear.',
    target: {stage: 'cover', sel: '#cover'},
    guide: {pose: 'point', x: 2, y: 188, s: 0.44}
  },
  {
    id: 'sim', kicker: '04 Publish', title: 'Audience Sim', mark: 'Audience',
    what: 'Plays your video to 100 to 1,000 AI personas and shows how it might spread. It is a practice run to compare edits, not a forecast.',
    how: ['Open tab 05 / Audience Sim.', 'Pick a population and press Run simulation.', 'Read the report, then try Auto-trim quiet pauses and run it again.'],
    when: 'You have two versions and want a second opinion before posting.',
    target: {stage: 'audience-sim', sel: '#audience-sim'},
    guide: {pose: 'hello', x: 4, y: 188, s: 0.44}
  },
  {
    id: 'explorer', kicker: '05 Learn', title: 'My Explorer', mark: 'Explorer',
    what: 'Your posted Reels as folders: one folder per account, one per Reel, and insight files inside with what to try next.',
    how: ['Go to Insights in the top bar.', 'Follow the steps there to connect through Windsor.', 'Open an account, then a Reel, then its insights.'],
    when: 'After you post, to learn what worked for your next video.',
    target: {hash: '#live-insights', sel: '#live-insights'},
    guide: {pose: 'point', x: 2, y: 188, s: 0.44}
  },
  {
    id: 'creators', kicker: '05 Learn', title: 'Creators', mark: 'Creators',
    what: 'What creators said after trying Cutline, and how much they cut from Reels they posted.',
    how: ['Press Creators in the top bar.', 'Read the cards and the "What they cut" band.'],
    when: 'You want to see how other creators use it.',
    target: {href: './creators.html'},
    guide: {pose: 'tada', x: 2, y: 186, s: 0.44}
  },
  {
    id: 'pick', kicker: 'Which one?', title: 'What should I use?', mark: 'use',
    what: 'Pick what you have and Cutline draws your route.',
    how: [],
    when: '',
    guide: {pose: 'think', x: 0, y: 186, s: 0.44}
  }
];

// The routes on the last stop. Each stop names a STEPS id or "download".
export const ROUTES = [
  {id: 'one', label: 'One finished video', stops: ['timeline', 'cuts', 'captions', 'cover', 'download']},
  {id: 'raw', label: 'Lots of raw clips', stops: ['merge', 'cuts', 'captions', 'music', 'download']},
  {id: 'unsure', label: 'Not sure it holds people', stops: ['timeline', 'story', 'sim']},
  {id: 'series', label: 'Making a series', stops: ['lore', 'story', 'cover']},
  {id: 'posted', label: 'Already posted it', stops: ['explorer', 'timeline']}
];

export const STOP_NAMES = Object.fromEntries([
  ...STEPS.map(step => [step.id, step.title.replace(' with AI review', '')]),
  ['download', 'Download']
]);

// The short tour Drip gives by itself on the first sign-in or guest visit.
// It points at the real page, so each stop names the element to light up
// (the first one that shows wins; a stop with none showing is left out, for
// example when Focus view hides Insights). Kept to six stops because every
// new visitor, judges included, goes through it once.
export const FIRST_RUN = [
  {id: 'hello', pose: 'hello', title: 'Hi, I\u2019m Drip', text: 'Cutline finds the slow parts of your Reel so you can fix them before you post. Six quick stops, about 30 seconds.', sel: []},
  {id: 'start', pose: 'point', title: 'Start here', text: 'Load one finished video, or switch to "Many raw clips" and Smart merge keeps the best take of each line.', sel: ['.start-card', '.poster']},
  {id: 'review', pose: 'snip', title: 'Find the slow parts', text: 'Press Review video and Cutline marks silent starts and long same shots. Then trim them in Review your cuts, with captions and music.', sel: ['#timeline']},
  {id: 'stages', pose: 'think', title: 'Shape it, then check it', text: 'These tabs take you on: story structure, series notes, your cover with an AI review, and a practice audience of AI viewers.', sel: ['nav.steps', '#studio-flow-bar']},
  {id: 'assistant', pose: 'point', title: 'Ask about your edit', text: 'Stuck? Ask the assistant in plain words. Its agents can check your cuts and ask Pattern Atlas for story ideas.', sel: ['#assistant-heading']},
  {id: 'learn', pose: 'tada', title: 'Learn after you post', text: 'Insights shows every Reel you posted, by account, with what to try next. Replay this tour or see every tool from the \u2733 Tour button.', sel: ['#live-insights', '.topbar-tour']}
];
