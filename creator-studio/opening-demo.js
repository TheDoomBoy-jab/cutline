// The before-and-after clip in the studio hero. It loops on its own, stays still
// for visitors who prefer reduced motion, and can always be paused.
const video = document.querySelector('#opening-demo-video');
const toggle = document.querySelector('#opening-demo-toggle');

if (video && toggle) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches;

  const paint = () => {
    toggle.firstElementChild.textContent = video.paused ? '▶' : '❚❚';
    toggle.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} the before and after clip`);
  };
  video.addEventListener('play', paint);
  video.addEventListener('pause', paint);
  toggle.addEventListener('click', () => {
    paused = !video.paused;
    if (paused) video.pause();
    else video.play().catch(() => {});
  });
  reducedMotion.addEventListener('change', () => {
    paused = reducedMotion.matches;
    if (paused) video.pause();
  });
  // Only play while it is on screen, including when the studio opens from the welcome page.
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !paused) video.play().catch(() => {});
    else video.pause();
  }).observe(video);
  paint();
}
