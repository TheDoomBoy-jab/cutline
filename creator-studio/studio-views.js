// One tool at a time. The studio page used to stack the editor, the Reel
// library and Insights in one very long scroll; now the top bar switches
// between three views and only the open one is shown:
//   studio   - load, review, edit, ask the agents, export (the default)
//   library  - #reel-library
//   insights - #live-insights (and the Instagram sharing panel)
// The view lives in #studio[data-view]; studio-views.css does the hiding.
const VIEW_SECTIONS = {library: ['reel-library'], insights: ['live-insights', 'instagram-connect', 'account-reels']};

/** The view a "#section" link belongs to. Anything unknown is in the studio view. */
export function viewForHash(hash) {
  const id = String(hash || '').replace(/^#/, '');
  return Object.keys(VIEW_SECTIONS).find(view => VIEW_SECTIONS[view].includes(id)) || 'studio';
}

/** The view that holds an element, or null when it is not inside #studio. */
export function viewForElement(element) {
  if (!element?.closest?.('#studio')) return null;
  for (const [view, ids] of Object.entries(VIEW_SECTIONS)) {
    if (ids.some(id => element.closest('#' + id))) return view;
  }
  return 'studio';
}

export function showView(view) {
  const studio = document.getElementById('studio');
  if (studio && studio.dataset.view !== view) studio.dataset.view = view;
}

if (typeof document !== 'undefined') showView(viewForHash(location.hash));
