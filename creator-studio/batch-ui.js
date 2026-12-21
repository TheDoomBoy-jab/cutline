import {reviewVideoFile, runReviewQueue, videoFileAllowed, MAX_BATCH_FILES} from './batch-review.js';
import {setupReviewComparison} from './reel-compare.js';
import {openReelLibrary, readReviewArchive} from './reel-library.js';

export function setupBatchReview(openInEditor) {
  const panel = document.querySelector('#reel-library');
  if (!panel) return;
  const $ = selector => panel.querySelector(selector);
  const picker = $('#batch-files');
  const start = $('#batch-start');
  const stop = $('#batch-stop');
  const status = $('#batch-status');
  const libraryStatus = $('#library-status');
  let storage = null;
  let reviews = [];
  let pending = [];
  let visibleCount = 24;
  let importing = false;
  let controller;
  const recentFiles = new Map();
  const cards = $('#batch-jobs');
  const updateComparison = setupReviewComparison(panel);
  let comparisonRecords;

  function renderLibrary() {
    if (comparisonRecords !== reviews) {
      updateComparison(reviews);
      comparisonRecords = reviews;
    }
    panel.classList.toggle('is-empty', !reviews.length);
    const query = $('#library-search').value.trim().toLowerCase();
    const matches = reviews.filter(review => [review.name, review.verdict.headline, review.pacing?.style]
      .some(value => value?.toLowerCase().includes(query)));
    $('#library-export').disabled = !matches.length;
    libraryStatus.textContent = matches.length + ' of ' + reviews.length + ' saved reviews';
    $('#library-more').hidden = matches.length <= visibleCount;
    const list = $('#library-results');
    list.replaceChildren();
    for (const review of matches.slice(0, visibleCount)) {
      const article = document.createElement('article');
      article.className = 'batch-card';
      const name = document.createElement('h3');
      name.textContent = review.name;
      const finding = document.createElement('strong');
      finding.textContent = review.verdict.headline;
      const action = document.createElement('p');
      action.textContent = review.verdict.action;
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = (review.pacing?.style || 'Pacing unavailable') + ' · ' + review.duration.toFixed(1) + 's · ' + review.findings.length + ' review points';
      const findings = document.createElement('ul');
      for (const item of review.findings) {
        const line = document.createElement('li');
        line.textContent = item.at.toFixed(1) + 's · ' + item.title + '. ' + item.detail;
        findings.append(line);
      }
      if (!review.audioMeasured) {
        const line = document.createElement('li');
        line.textContent = 'Audio was unavailable. Check the opening with sound.';
        findings.append(line);
      }
      details.append(summary, findings);
      const buttons = document.createElement('div');
      buttons.className = 'batch-buttons';
      if (recentFiles.has(review.id)) {
        const edit = document.createElement('button');
        edit.className = 'button';
        edit.textContent = 'Open original in editor';
        edit.onclick = () => {
          if (!openInEditor(recentFiles.get(review.id))) libraryStatus.textContent = 'Wait for the active analysis to finish.';
        };
        buttons.append(edit);
      }
      const remove = document.createElement('button');
      remove.className = 'button';
      remove.textContent = 'Remove report';
      remove.setAttribute('aria-label', 'Remove report for ' + review.name);
      remove.onclick = async () => {
        if (!confirm('Remove this review report from this browser?')) return;
        try {
          if (review.persisted) await storage.remove(review.id);
          reviews = reviews.filter(entry => entry.id !== review.id);
          recentFiles.delete(review.id);
          renderLibrary();
        } catch {
          libraryStatus.textContent = 'The review could not be removed. Try again.';
        }
      };
      buttons.append(remove);
      article.append(name, finding, action, details, buttons);
      list.append(article);
    }
    return matches;
  }

  const ready = openReelLibrary().then(async database => {
    const saved = await database.list();
    storage = database;
    reviews = saved.sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt))
      .map(review => ({...review, persisted: true}));
    renderLibrary();
  }).catch(() => {
    renderLibrary();
    status.textContent = 'Browser storage is unavailable. Export reports before closing this tab.';
  });

  picker.addEventListener('change', () => {
    const files = Array.from(picker.files);
    const eligible = files.filter(videoFileAllowed);
    pending = eligible.slice(0, MAX_BATCH_FILES);
    start.disabled = importing || pending.length === 0;
    status.textContent = pending.length + ' ready. ' + (files.length - pending.length)
      + ' skipped by type, file size, or batch limit.';
    picker.value = '';
  });
  $('#library-search').addEventListener('input', () => {
    visibleCount = 24;
    renderLibrary();
  });
  $('#library-more').onclick = () => {
    visibleCount += 24;
    renderLibrary();
  };
  $('#library-export').onclick = () => {
    const records = renderLibrary().map(({persisted, ...record}) => record);
    const archive = new Blob([JSON.stringify({schema: 'cutline-library/v1', records})], {type: 'application/json'});
    if (records.length > 500 || archive.size > 5 * 1024 * 1024) {
      libraryStatus.textContent = 'Filter the library to export smaller groups of reports (up to 500 reports or 5 MB).';
      return;
    }
    const url = URL.createObjectURL(archive);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cutline-reviews.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  $('#library-import').addEventListener('change', async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file || controller || importing) return;
    importing = true;
    event.target.disabled = true;
    start.disabled = true;
    try {
      if (file.size > 5 * 1024 * 1024) throw Error('Report archive exceeds 5 MB.');
      const incoming = readReviewArchive(await file.text());
      await ready;
      const ids = new Set(reviews.map(review => review.id));
      const fresh = incoming.filter(record => {
        if (ids.has(record.id)) return false;
        ids.add(record.id);
        return true;
      });
      let saved = 0;
      if (storage && fresh.length) {
        saved = await storage.addNew(fresh);
        const persisted = await storage.list();
        reviews = [...reviews.filter(review => !review.persisted),
          ...persisted.map(review => ({...review, persisted: true}))];
      } else {
        reviews = [...reviews, ...fresh];
      }
      reviews.sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
      renderLibrary();
      libraryStatus.textContent = (storage ? saved : fresh.length) + ' imported.'
        + (storage ? '' : ' Reports are in this tab only.');
    } catch (error) {
      libraryStatus.textContent = 'Import stopped. ' + error.message;
    } finally {
      importing = false;
      event.target.disabled = false;
      start.disabled = pending.length === 0;
    }
  });

  stop.onclick = () => {
    controller?.abort();
    stop.disabled = true;
    status.textContent = 'Stopping the queue. Current decode may need a moment to finish.';
  };
  start.onclick = async () => {
    if (controller || importing || !pending.length) return;
    controller = new AbortController();
    const {signal} = controller;
    picker.disabled = true;
    $('#library-import').disabled = true;
    start.disabled = true;
    stop.disabled = false;
    const files = pending;
    pending = [];
    recentFiles.clear();
    cards.replaceChildren();
    let completed = 0, failed = 0, unsaved = 0;
    const jobs = files.map(file => {
      const row = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = file.name;
      const message = document.createElement('span');
      message.textContent = 'Queued';
      row.append(name, message);
      cards.append(row);
      return {file, message};
    });
    await ready;
    status.textContent = 'Reviewing ' + files.length + ' videos.';
    try {
      await runReviewQueue(jobs, async ({file, message}) => {
        message.textContent = 'Decoding…';
        let review;
        try {
          review = await reviewVideoFile(file, {signal, onProgress(percent) {
            message.textContent = 'Checking frames · ' + percent + '%';
          }});
        } catch (error) {
          if (!signal.aborted) failed++;
          message.textContent = signal.aborted ? 'Stopped' : error.message;
          return;
        }
        try {
          if (!storage) throw Error('Storage unavailable');
          await storage.add(review);
          review.persisted = true;
        } catch {
          unsaved++;
        }
        completed++;
        message.textContent = (review.persisted ? 'Saved · ' : 'This tab only · ') + review.verdict.headline;
        recentFiles.set(review.id, file);
        reviews = [review, ...reviews];
        renderLibrary();
      }, {signal, limit: navigator.deviceMemory && navigator.deviceMemory < 4 ? 1 : 2});
    } finally {
      for (const job of jobs) if (job.message.textContent === 'Queued') job.message.textContent = 'Stopped';
      status.textContent = completed + ' reviewed · ' + failed + ' failed · ' + (files.length - failed - completed) + ' stopped.'
        + (unsaved ? ' ' + unsaved + ' report(s) are in this tab only. Export them before leaving.' : '');
      controller = null;
      picker.disabled = false;
      $('#library-import').disabled = false;
      stop.disabled = true;
      renderLibrary();
    }
  };
}
