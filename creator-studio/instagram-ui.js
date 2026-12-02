const panel = document.querySelector('#instagram-connect');

if (panel) {
  const status = panel.querySelector('#instagram-status');
  const connect = panel.querySelector('#instagram-start');
  const disconnect = panel.querySelector('#instagram-disconnect');
  const result = new URL(location.href).searchParams.get('instagram');
  if (result) {
    const url = new URL(location.href);
    url.searchParams.delete('instagram');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  const workspace = document.createElement('div');
  workspace.className = 'ig-workspace';
  workspace.hidden = true;
  workspace.innerHTML = `
    <div class="ig-card">
      <h3>Publish a Reel</h3>
      <label for="ig-video-url">Direct HTTPS video URL</label>
      <input id="ig-video-url" type="url" placeholder="https://example.com/cutline-edited.mp4">
      <label for="ig-caption">Caption</label>
      <textarea id="ig-caption" rows="3" maxlength="2200"></textarea>
      <label><input id="ig-share-feed" type="checkbox" checked> Also share to feed</label>
      <fieldset id="ig-audio-picker" hidden>
        <legend>Instagram sound</legend>
        <label for="ig-audio-query">Search sounds</label>
        <input id="ig-audio-query" type="search" maxlength="200" placeholder="Leave blank for trending sounds">
        <label for="ig-audio-type">Sound type</label>
        <select id="ig-audio-type"><option value="music">Music</option><option value="original_sound">Original sounds</option></select>
        <button class="button" id="ig-audio-find" type="button">Find sounds</button>
        <p class="small" id="ig-audio-status" role="status"></p>
        <label for="ig-audio-choice">Sound to use</label>
        <select id="ig-audio-choice"><option value="">Keep video audio only</option></select>
        <a class="small" id="ig-audio-preview" target="_blank" rel="noopener noreferrer" hidden>Listen on Instagram</a>
        <div id="ig-audio-mix" hidden>
          <label>Instagram sound volume <input id="ig-audio-volume" type="number" min="1" max="100" value="50"></label>
          <label>Video audio volume <input id="ig-video-volume" type="number" min="1" max="100" value="100"></label>
          <p class="small muted">Instagram adds your chosen sound when it publishes the Reel.</p>
        </div>
      </fieldset>
      <label><input id="ig-track" type="checkbox" disabled> This URL is my latest Cutline export. Collect Insights after 24 hours.</label>
      <p id="ig-export-status" class="small">Export an analyzed video from this tab to enable tracking.</p>
      <button class="button primary" id="ig-review-publish" type="button">Review Reel</button>
      <p class="small" id="ig-publish-status" role="status"></p>
    </div>
    <div class="ig-card">
      <h3>Reel status and results</h3>
      <button class="button" id="ig-refresh" type="button">Refresh results</button>
      <p class="small" id="ig-insights-status" role="status"></p>
      <ul id="ig-jobs"></ul>
    </div>`;
  panel.append(workspace);
  const $ = selector => workspace.querySelector(selector);

  const dialog = document.createElement('dialog');
  dialog.className = 'ig-confirm-dialog';
  dialog.setAttribute('aria-labelledby', 'ig-confirm-title');
  dialog.innerHTML = `
    <h3 id="ig-confirm-title">Confirm Instagram publication</h3>
    <pre id="ig-confirm-summary" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
    <div class="edit-actions">
      <button class="button" id="ig-confirm-no" type="button" autofocus>Cancel</button>
      <button class="button primary" id="ig-confirm-yes" type="button">Approve publication</button>
    </div>`;
  document.body.append(dialog);

  let account = null;
  let sounds = new Map();
  let lastExport = null;
  let canTrack = false;
  let workerOnline = false;
  let reviewed = null;
  let pollTimer;
  let generation = 0;
  const review = $('#ig-review-publish');
  const publishStatus = $('#ig-publish-status');
  const insightStatus = $('#ig-insights-status');

  async function request(path, options = {}) {
    const response = await fetch('/api/instagram/' + path, {cache: 'no-store', ...options});
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Instagram request failed');
    return data;
  }

  async function refreshJobs(expected = generation) {
    clearTimeout(pollTimer);
    try {
      const {jobs} = await request('insights');
      if (expected !== generation) return;
      const list = $('#ig-jobs');
      list.replaceChildren();
      for (const job of jobs) {
        const row = document.createElement('li');
        const age = job.outcome?.measuredAtHours.toFixed(1);
        row.textContent = job.message + (job.mediaId ? ' Reel ' + job.mediaId + '.' : '')
          + (age ? ' Reach: ' + job.outcome.reach + ' at ' + age + 'h.' : '');
        list.append(row);
      }
      const records = jobs.flatMap(job => job.outcome?.eligible ? [job.outcome] : []);
      let summary = jobs.length ? jobs.length + ' recent Cutline submission(s).' : 'No Cutline submissions yet.';
      if (records.length) {
        document.dispatchEvent(new CustomEvent('cutline-import-outcomes', {detail: {
          records,
          finish({added, skipped, error}) {
            summary += error ? ' Ledger unchanged: ' + error : ' Ledger: ' + added + ' added, ' + skipped + ' already recorded.';
          },
        }}));
      }
      insightStatus.textContent = summary;
      if (jobs.some(job => ['creating', 'processing', 'publishing', 'confirming'].includes(job.state))) {
        pollTimer = setTimeout(() => refreshJobs(expected), 15000);
      }
    } catch (error) {
      if (expected === generation) insightStatus.textContent = 'Could not refresh Reel results. Try again.';
    }
  }

  async function refresh() {
    const expected = ++generation;
    clearTimeout(pollTimer);
    account = null;
    workspace.hidden = true;
    $('#ig-audio-picker').hidden = true;
    sounds.clear();
    $('#ig-audio-choice').replaceChildren(new Option('Keep video audio only', ''));
    updateSound();
    connect.hidden = true;
    disconnect.hidden = true;
    try {
      const data = await request('status');
      if (expected !== generation) return;
      if (data.nativeAudio) panel.hidden = false;
      if (!data.configured) {
        status.textContent = 'Instagram sharing is unavailable. You can still export your Reel.';
      } else if (data.connected) {
        account = data.username;
        disconnect.hidden = false;
        workspace.hidden = !data.canPublish;
        if (data.canPublish) {
          canTrack = data.canTrack;
          workerOnline = data.workerOnline;
          $('#ig-audio-picker').hidden = !data.canUseAudio;
          connect.textContent = data.nativeAudio ? 'Connect Instagram through Facebook' : 'Connect Instagram';
          review.disabled = !workerOnline;
          $('#ig-track').disabled = !lastExport || !canTrack;
          if (!canTrack) {
            $('#ig-track').checked = false;
            $('#ig-export-status').textContent = 'Reconnect and grant Insights access to track this export.';
            connect.hidden = false;
          }
          status.textContent = 'Connected as @' + account + '.' + (workerOnline ? '' : ' Scheduled publishing worker is offline.');
          await refreshJobs(expected);
        } else if (data.workflowConfigured) {
          status.textContent = 'Reconnect Instagram to grant access for Reel publishing and Insights.';
          connect.hidden = false;
        } else {
          status.textContent = 'Connected as @' + account + '. Scheduled publishing is not configured.';
        }
      } else {
        connect.hidden = false;
        connect.textContent = data.nativeAudio ? 'Connect Instagram through Facebook' : 'Connect Instagram';
        status.textContent = result === 'choose_page' ? 'Connect exactly one Instagram Professional account through a Facebook Page for this setup.'
          : result === 'cancelled' ? 'Instagram connection was cancelled.'
          : result && result !== 'connected' ? 'Could not complete Instagram connection. Try again.'
          : 'Connect an Instagram Professional account.';
      }
    } catch {
      if (expected === generation) status.textContent = 'Instagram connection is available on the deployed Cutline site.';
    }
  }

  disconnect.addEventListener('click', async () => {
    disconnect.disabled = true;
    try {
      await request('disconnect', {method: 'POST'});
      await refresh();
    } catch {
      status.textContent = 'Could not disconnect. Please retry.';
    } finally {
      disconnect.disabled = false;
    }
  });

  document.addEventListener('cutline-edit-exported', ({detail}) => {
    lastExport = detail;
    $('#ig-track').disabled = !canTrack;
    $('#ig-track').checked = false;
    $('#ig-export-status').textContent = 'Latest export strategy: ' + detail.strategy + '. Use the URL that hosts this exact MP4.';
  });

  function updateSound() {
    const chosen = sounds.get($('#ig-audio-choice').value);
    $('#ig-audio-mix').hidden = !chosen;
    const preview = $('#ig-audio-preview');
    preview.hidden = !chosen?.preview;
    if (chosen?.preview) preview.href = chosen.preview;
    else preview.removeAttribute('href');
  }

  $('#ig-audio-choice').addEventListener('change', updateSound);
  $('#ig-audio-find').addEventListener('click', async event => {
    const expected = generation;
    const button = event.currentTarget;
    const feedback = $('#ig-audio-status');
    const choice = $('#ig-audio-choice');
    const params = new URLSearchParams({
      action:'audio', type:$('#ig-audio-type').value, query:$('#ig-audio-query').value.trim(),
    });
    button.disabled = true;
    feedback.textContent = 'Looking up Instagram sounds…';
    try {
      const result = await request('status?' + params);
      if (generation !== expected) return;
      sounds = new Map(result.tracks.map(track => [track.id, track]));
      choice.replaceChildren(new Option('Keep video audio only', ''),
        ...result.tracks.map(track => new Option([track.title,track.artist].filter(Boolean).join(' · '),track.id)));
      updateSound();
      feedback.textContent = result.tracks.length ? 'Choose a sound from the list.' : 'Instagram returned no matches.';
    } catch (error) {
      if (generation === expected) feedback.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  review.addEventListener('click', () => {
    const videoUrl = $('#ig-video-url').value.trim();
    if (!URL.canParse(videoUrl) || new URL(videoUrl).protocol !== 'https:') {
      publishStatus.textContent = 'Enter a direct HTTPS video URL.';
      return;
    }
    const track = sounds.get($('#ig-audio-choice').value);
    const levels = [$('#ig-audio-volume'),$('#ig-video-volume')];
    if (track && levels.some(input => !input.value || !input.checkValidity())) {
      publishStatus.textContent = 'Set the sound and video volumes between 1 and 100.';
      return;
    }
    reviewed = {
      confirmed: true,
      account,
      videoUrl,
      caption: $('#ig-caption').value,
      shareToFeed: $('#ig-share-feed').checked,
      edit: $('#ig-track').checked ? lastExport : null,
      ...(track ? {audio:{id:track.id,musicVolume:levels[0].valueAsNumber,videoVolume:levels[1].valueAsNumber}} : {}),
    };
    dialog.querySelector('#ig-confirm-summary').textContent = [
      '@' + reviewed.account,
      reviewed.videoUrl,
      'Caption: ' + (reviewed.caption || '(empty)'),
      'Share to feed: ' + (reviewed.shareToFeed ? 'Yes' : 'No'),
      track ? `Instagram sound: ${[track.title,track.artist].filter(Boolean).join(' · ')} (${reviewed.audio.musicVolume}% music, ${reviewed.audio.videoVolume}% video)`
        : 'Sound: Video audio only',
      reviewed.edit ? '24-hour Insights: ' + reviewed.edit.strategy + ' · export ' + reviewed.edit.outputHash.slice(0, 12)
        : '24-hour Insights: Off',
    ].join('\n');
    dialog.showModal();
  });

  dialog.querySelector('#ig-confirm-no').addEventListener('click', () => dialog.close());
  dialog.querySelector('#ig-confirm-yes').addEventListener('click', async () => {
    const approved = reviewed;
    dialog.close();
    review.disabled = true;
    publishStatus.textContent = 'Submitting approved Reel…';
    try {
      const data = await request('publish', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(approved),
      });
      publishStatus.textContent = data.message;
      await refreshJobs();
    } catch (error) {
      publishStatus.textContent = 'Could not confirm submission (' + error.message + '). Refresh results before trying again.';
    } finally {
      review.disabled = !workerOnline;
    }
  });

  $('#ig-refresh').addEventListener('click', () => refresh());
  refresh();
}
