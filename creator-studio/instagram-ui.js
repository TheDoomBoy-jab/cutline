const panel=document.querySelector('#instagram-connect');
const status=panel?.querySelector('#instagram-status');
const connect=panel?.querySelector('#instagram-start');
const disconnect=panel?.querySelector('#instagram-disconnect');

if(panel){
  const result=new URL(location.href).searchParams.get('instagram');
  if(result){history.replaceState(null,'',location.pathname+location.hash)}

  const workspace=document.createElement('div');
  workspace.className='ig-workspace';
  workspace.hidden=true;
  workspace.innerHTML=`
    <div class="ig-card">
      <h3>Publish Reel (approval required)</h3>
      <p class="small">Meta ingests Reels from a public HTTPS URL. Reviewing and confirming below publishes directly to your connected Instagram account.</p>
      <label for="ig-video-url">Public HTTPS Reel URL</label>
      <input id="ig-video-url" type="url" placeholder="https://example.com/cutline-edited.mp4">
      <label for="ig-caption">Caption</label>
      <textarea id="ig-caption" rows="3" maxlength="2200" placeholder="Write your caption…"></textarea>
      <label><input id="ig-share-feed" type="checkbox" checked> Also share to profile grid / feed</label>
      <button class="button primary" id="ig-review-publish" type="button">Review &amp; publish Reel</button>
      <p class="small" id="ig-publish-status" role="status"></p>
    </div>
    <div class="ig-card">
      <h3>Pull Insights into Learning Ledger</h3>
      <p class="small">Fetches recent Reels reach and follower count from Instagram Graph API and updates the RL policy in review mode.</p>
      <label for="ig-strategy-tag">Tag imported batch as strategy</label>
      <select id="ig-strategy-tag">
        <option value="preserve">preserve</option>
        <option value="trim-quiet">trim-quiet</option>
        <option value="tight-opening">tight-opening</option>
      </select>
      <button class="button" id="ig-pull-insights" type="button">Pull recent Insights</button>
      <p class="small" id="ig-insights-status" role="status"></p>
    </div>`;
  panel.append(workspace);

  const dialog=document.createElement('dialog');
  dialog.className='ig-confirm-dialog';
  dialog.innerHTML=`
    <h3>Confirm Instagram Reel publication</h3>
    <p class="small">This action is irreversible and publishes directly via Instagram Graph API.</p>
    <p class="small" id="ig-confirm-summary"></p>
    <div class="edit-actions">
      <button class="button primary" id="ig-confirm-yes" type="button">Confirm &amp; publish</button>
      <button class="button" id="ig-confirm-no" type="button">Cancel</button>
    </div>`;
  document.body.append(dialog);

  let connectedUser=null;
  const pubStatus=workspace.querySelector('#ig-publish-status');
  const insStatus=workspace.querySelector('#ig-insights-status');

  async function refresh(){
    try{
      const response=await fetch('/api/instagram/status',{credentials:'same-origin',cache:'no-store'});
      if(!response.ok)throw Error('Connection status unavailable');
      const data=await response.json();
      if(!data.configured){connectedUser=null;workspace.hidden=true;status.textContent='Instagram is not configured on this deployment yet. Local video tools are ready.';connect.hidden=true;disconnect.hidden=true;return}
      if(data.connected){connectedUser=data.username;workspace.hidden=false;status.textContent=`Connected as @${data.username}. Approved publishing and Insights import are ready.`;connect.hidden=true;disconnect.hidden=false;return}
      connectedUser=null;workspace.hidden=true;
      status.textContent=result==='cancelled'?'Instagram connection was cancelled.':result==='invalid_state'?'Login expired or could not be verified. Please try again.':result==='connection_failed'?'Instagram did not complete the connection. Check the app settings and try again.':'Connect a Professional account to prepare for approved publishing and Insights sync.';
      connect.hidden=false;disconnect.hidden=true;
    }catch{connectedUser=null;workspace.hidden=true;status.textContent='Instagram connection becomes available on the deployed Cutline site. Local video tools still work.';connect.hidden=true;disconnect.hidden=true}
  }

  disconnect.addEventListener('click',async()=>{
    disconnect.disabled=true;
    try{const response=await fetch('/api/instagram/disconnect',{method:'POST',credentials:'same-origin'});if(!response.ok)throw Error();await refresh()}
    catch{status.textContent='Could not disconnect right now. Please retry.'}
    finally{disconnect.disabled=false}
  });

  workspace.querySelector('#ig-review-publish').addEventListener('click',()=>{
    const videoUrl=workspace.querySelector('#ig-video-url').value.trim();
    if(!videoUrl.startsWith('https://')){pubStatus.textContent='Enter a valid public HTTPS video URL.';return}
    const caption=workspace.querySelector('#ig-caption').value;
    dialog.querySelector('#ig-confirm-summary').textContent=`Account: @${connectedUser} · URL: ${videoUrl} · Caption: ${caption?caption.slice(0,120):'(empty)'}`;
    dialog.showModal();
  });

  dialog.querySelector('#ig-confirm-no').addEventListener('click',()=>{dialog.close();pubStatus.textContent='Publication cancelled.'});
  dialog.querySelector('#ig-confirm-yes').addEventListener('click',async()=>{
    dialog.close();
    const btn=workspace.querySelector('#ig-review-publish');btn.disabled=true;
    pubStatus.textContent='Submitting Reel to Instagram Graph API…';
    try{
      const response=await fetch('/api/instagram/publish',{
        method:'POST',
        credentials:'same-origin',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          confirmed:true,
          videoUrl:workspace.querySelector('#ig-video-url').value.trim(),
          caption:workspace.querySelector('#ig-caption').value,
          shareToFeed:workspace.querySelector('#ig-share-feed').checked,
        }),
      });
      const data=await response.json();
      if(!response.ok)throw Error(data.message||data.error||'Publish failed');
      pubStatus.textContent=data.pending?`Upload processing (container ${data.containerId}). Check Instagram shortly.`:`Published Reel ${data.mediaId??''} to @${data.username}.`;
    }catch(error){pubStatus.textContent=`Publish stopped: ${error.message}`}
    finally{btn.disabled=false}
  });

  workspace.querySelector('#ig-pull-insights').addEventListener('click',async()=>{
    const btn=workspace.querySelector('#ig-pull-insights');btn.disabled=true;
    insStatus.textContent='Fetching recent Reels Insights…';
    try{
      const response=await fetch('/api/instagram/insights',{credentials:'same-origin',cache:'no-store'});
      const data=await response.json();
      if(!response.ok)throw Error(data.message||data.error||'Insights unavailable');
      const followers=Number(data.followers)||0;
      if(followers<=0)throw Error('Account follower count unavailable from API');
      const strategy=workspace.querySelector('#ig-strategy-tag').value;
      const records=(data.posts||[])
        .filter(p=>Number.isFinite(p.metrics?.reach)&&p.metrics.reach>=0)
        .map(p=>({id:`ig:${p.id}`,strategy,reach:p.metrics.reach,followers}));
      if(!records.length){insStatus.textContent='No posts with reach metrics returned yet.';return}
      document.dispatchEvent(new CustomEvent('cutline-import-outcomes',{detail:{records}}));
      insStatus.textContent=`Imported ${records.length} post(s) from @${data.username} into the Learning Ledger.`;
    }catch(error){insStatus.textContent=`Insights pull stopped: ${error.message}`}
    finally{btn.disabled=false}
  });

  refresh();
}
