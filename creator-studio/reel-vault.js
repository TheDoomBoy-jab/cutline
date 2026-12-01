const instagramAccount = Promise.resolve({configured:false,connected:false}); // Direct Instagram sign-in is deferred.
import {listPublishedReels,savePublishedReel,clearPublishedReels} from './published-reels.js';
export let vault;
let client;
let pendingFactor;
let generation = 0;
let signingOut = false;
const $ = id => document.getElementById(id);
const message = text => {
  $('vault-status').textContent = text;
  $('sign-in-status').textContent = text;
};

function showStudio(show) {
  const workspace = $('studio-workspace');
  if (workspace.hidden === !show) return;
  workspace.hidden = !show;
  $('sign-in').hidden = show;
  (show ? $('vault-mfa-home') : $('sign-in-mfa')).append($('vault-mfa'));
  if (show && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

export function showSignInError(error) {
  message(error.message || 'Could not open the studio.');
  $('sign-in-retry').hidden = false;
}

async function loadSupabase() {
  const script = document.createElement('script');
  script.src = new URL('./vendor/supabase/supabase.js', import.meta.url).href;
  await new Promise((resolve, reject) => {
    script.onload = resolve;
    script.onerror = () => reject(Error('Could not load the sign-in library.'));
    document.head.append(script);
  });
  if (typeof window.supabase?.createClient !== 'function') throw Error('Sign-in library unavailable.');
  return window.supabase;
}

async function call(session, action, key) {
  const response = await fetch('/api/vault', {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Vault ' + session.access_token},
    body:JSON.stringify({action, key}),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}

function notify(value) {
  vault = value;
  document.dispatchEvent(new CustomEvent('cutline-vault-change', {detail:value}));
}

async function update(session) {
  const attempt = ++generation;
  $('sign-in-retry').hidden = true;
  $('vault-login').hidden = !!session;
  $('vault-signout').hidden = !session;
  $('vault-enroll').hidden = true;
  $('vault-disconnect').hidden = true;
  $('vault-connect').hidden = true;
  $('vault-mfa').hidden = true;
  $('vault-mfa').reset();
  $('vault-mfa-secret').hidden = true;
  $('vault-mfa-secret').textContent = '';
  $('vault-content').hidden = true;
  pendingFactor = null;
  notify(undefined);
  if (!session) {
    const account = await instagramAccount;
    if (attempt !== generation) return;
    if (account.connected && !signingOut) return openInstagram(account);
    showStudio(false);
    return message('Choose a sign-in method to open your studio.');
  }
  try {
    const level = await client.auth.mfa.getAuthenticatorAssuranceLevel(session.access_token);
    if (level.error) throw level.error;
    if (attempt !== generation) return;
    if (level.data.nextLevel === 'aal2' && level.data.currentLevel !== 'aal2') {
      const factors = await client.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      if (attempt !== generation) return;
      pendingFactor = factors.data.totp.find(factor => factor.status === 'verified')?.id;
      if (!pendingFactor) throw Error('No supported authenticator is available for this session.');
      showStudio(false);
      $('sign-in-mfa').append($('vault-mfa'));
      $('vault-mfa').hidden = false;
      return message('Verify with your authenticator to open the vault.');
    }
    const settings = await call(session, 'status');
    if (attempt !== generation) return;
    const owner = session.user.id;
    const auth = async () => {
      const result = await client.auth.getSession();
      if (result.error || result.data.session?.user.id !== owner) throw Error('Sign in to open your vault.');
      return 'Vault ' + result.data.session.access_token;
    };
    notify({
      owner, connected:settings.connected, auth,
      async list() {
        const response = await client.from('cutline_reels').select('snapshot').eq('owner',owner).order('published_date',{ascending:false}).limit(500);
        if (response.error) throw response.error;
        return response.data.map(row => row.snapshot);
      },
      async save(reel) {
        await auth();
        const response = await client.from('cutline_reels').upsert({
          owner, media_id:reel.mediaId, published_date:reel.publishedDate, snapshot:reel,
        }, {onConflict:'owner,media_id'});
        if (response.error) throw response.error;
      },
    });
    $('vault-key-label').hidden = settings.connected;
    $('vault-key-label').querySelector('input').required = false;
    $('vault-connect').hidden = settings.connected;
    $('vault-disconnect').hidden = !settings.connected;
    $('vault-enroll').hidden = level.data.nextLevel === 'aal2';
    $('vault-content').hidden = false;
    showStudio(true);
    message(settings.connected ? 'Vault unlocked. Windsor is connected.' : 'Vault unlocked. Save your Windsor key once to enable live tracking.');
  } catch (error) {
    if (attempt === generation) showSignInError(error);
  }
}

function openInstagram(account) {
  const owner = 'instagram-' + account.userId;
  notify({owner,provider:'instagram',connected:false,
    auth:async () => {throw Error('Use your Instagram Reel library above. Windsor uses the separate cloud vault login.');},
    list:() => listPublishedReels(owner),save:reel => savePublishedReel(reel,owner)});
  $('vault-login').hidden = true;
  $('vault-signout').hidden = false;
  $('vault-enroll').hidden = true;
  $('vault-connect').hidden = true;
  $('vault-disconnect').hidden = true;
  $('vault-content').hidden = false;
  $('vault-signout').onclick = async () => {
    try {
      const response = await fetch('/api/instagram/disconnect',{method:'POST'});
      if (!response.ok) throw Error('Could not sign out of Instagram. Please retry.');
      await clearPublishedReels(owner).catch(() => {});
      location.reload();
    } catch(error) { message(error.message); }
  };
  showStudio(true);
  message('Signed in as @' + account.username + '. Your Instagram Reels appear in “Your Reels, together”. The cloud vault and its two-factor settings use your separate Google or GitHub login.');
}

export async function startVault() {
  $('sign-in-retry').onclick = () => location.reload();
  const account = await instagramAccount;
  $('instagram-sign-in').hidden = !account.configured;
  $('instagram-sign-in-note').textContent = account.configured
    ? 'For Instagram Creator and Business accounts. You approve access on Instagram.'
    : 'Sign in here, then use your saved Windsor connection for Instagram insights.';

  const response = await fetch('/api/vault', {cache:'no-store'});
  const local = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  if (!response.ok && account.connected) return openInstagram(account);
  if (!response.ok && !(local && response.status === 404)) throw Error('Could not check vault availability.');
  const config = response.ok ? await response.json() : {};
  if (!config.url && account.connected) return openInstagram(account);
  if (!config.url && !local) throw Error('Sign-in is awaiting provider setup.');
  if (!config.url) {
    message('Account vault setup is pending. Reels saved here are available on this browser.');
    $('vault-content').hidden = false;
    showStudio(true);
    return;
  }
  const supabase = await loadSupabase();
  client = supabase.createClient(config.url, config.publishableKey, {
    auth:{flowType:'pkce', storageKey:'cutline-vault-auth'},
  });
  const intent = sessionStorage.getItem('cutline-vault-reel');
  if (intent && !location.search) {
    const query = new URLSearchParams(intent);
    for (const [field, key] of [['mediaId','reel'],['publishedDate','published']]) {
      const input = $('live-insights-form').elements[field];
      if (!input.value) input.value = query.get(key) || '';
    }
    sessionStorage.removeItem('cutline-vault-reel');
  }
  if (!config.providers?.length) throw Error('Sign-in is awaiting provider setup.');
  for (const button of $('vault-login').querySelectorAll('[data-provider]')) {
    button.hidden = !config.providers?.includes(button.dataset.provider);
    button.onclick = async () => {
      const query = new URLSearchParams(location.search);
      sessionStorage.setItem('cutline-vault-reel', new URLSearchParams({
        reel:query.get('reel') || '', published:query.get('published') || '',
      }));
      const {error} = await client.auth.signInWithOAuth({
        provider:button.dataset.provider, options:{redirectTo:location.origin + '/#live-insights'},
      });
      if (error) message(error.message);
    };
  }
  $('vault-signout').onclick = async () => {
    signingOut = true;
    try {
      if (account.connected) {
        const disconnected = await fetch('/api/instagram/disconnect',{method:'POST'});
        if (!disconnected.ok) throw Error('Could not sign out of Instagram. Retry before leaving this device.');
      }
      const {error} = await client.auth.signOut({scope:'local'});
      if (error) throw error;
      if (account.connected) location.reload();
    } catch(error) { signingOut = false; message(error.message); }
  };
  $('vault-enroll').onclick = async () => {
    const button = $('vault-enroll');
    button.disabled = true;
    try {
      const {data,error} = await client.auth.mfa.enroll({factorType:'totp'});
      if (error) throw error;
      pendingFactor = data.id;
      $('vault-enroll').hidden = true;
      $('vault-mfa-secret').textContent = 'Add this setup key to your authenticator: ' + data.totp.secret;
      $('vault-mfa-secret').hidden = false;
      $('vault-mfa').hidden = false;
    } catch (error) { message(error.message); }
    finally { button.disabled = false; }
  };
  $('vault-mfa').onsubmit = async event => {
    event.preventDefault();
    if (!pendingFactor) return;
    const {error} = await client.auth.mfa.challengeAndVerify({
      factorId:pendingFactor, code:event.currentTarget.elements.code.value,
    });
    if (error) message(error.message);
  };
  for (const [id, action] of [['vault-connect','connect'],['vault-disconnect','disconnect']]) {
    $(id).onclick = async () => {
      const button = $(id);
      const key = $('live-insights-form').elements.apiKey;
      button.disabled = true;
      try {
        const {data,error} = await client.auth.getSession();
        if (error || !data.session) throw Error('Sign in to open your vault.');
        await call(data.session, action, action === 'connect' ? key.value.trim() : undefined);
        key.value = '';
        await update(data.session);
      } catch (error) { message(error.message); }
      finally { button.disabled = false; }
    };
  }
  client.auth.onAuthStateChange((event,session) => {
    if (event !== 'TOKEN_REFRESHED' && event !== 'USER_UPDATED') setTimeout(() => update(session), 0);
  });
}
