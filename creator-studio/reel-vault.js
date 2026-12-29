import {callbackState,authError} from './auth-flow.js';
import {
  readVaultConfigCache,
  writeVaultConfigCache,
  readVaultProfileCache,
  writeVaultProfileCache,
  readRecentSignins,
  rememberSignin,
} from './account-cache.js';
import {INVITE_ONLY, instagramSignIn, instagramSignOut, instagramResultText} from './instagram-client.js';
import {clearAndLeave, forgetWindsor, leaveWhenSignedOutElsewhere, takeSignedOutMessage} from './local-data.js';
export let vault;
let client;
let pendingFactor;
let generation = 0;
let callbackError;
let confirmLogoutRef = () => {};
let authMode = 'signin';
let allowSignup=false;
// The Instagram sign-in this browser holds, if any. Used when no Cutline account is signed in.
let instagram = {configured:false, owner:null, accounts:[]};
const INSTAGRAM_KEY = 'cutline-instagram-signed-in';
const $ = id => document.getElementById(id);
const message = text => {
  $('vault-status').textContent = text;
  $('sign-in-status').textContent = text;
};

const GUEST_KEY = 'cutline-guest';
function guestRequested() {
  if (location.hash === '#guest' || new URLSearchParams(location.search).has('guest')) return true;
  try { return sessionStorage.getItem(GUEST_KEY) === '1'; } catch { return false; }
}
// Guest studio: the full local editor, assistant and agent network with no account.
// Saved Reels and Instagram features stay behind sign-in.
export function enterGuestStudio() {
  try { sessionStorage.setItem(GUEST_KEY, '1'); } catch {}
  document.documentElement.dataset.guest = 'true';
  $('vault-content').hidden = true;
  const logout = $('header-logout');
  logout.textContent = 'Sign in';
  logout.onclick = leaveGuestStudio;
  showStudio(true);
  message('Guest studio: everything runs on this device. Sign in to save Reels and see your Insights.');
  if (location.hash === '#guest') history.replaceState(null, '', location.pathname + '#studio');
}
function leaveGuestStudio() {
  try { sessionStorage.removeItem(GUEST_KEY); } catch {}
  delete document.documentElement.dataset.guest;
  $('header-logout').textContent = 'Log out';
  showStudio(false);
  $('sign-in-card-wrap').scrollIntoView({behavior: 'smooth'});
}
function wireGuestButtons() {
  for (const button of document.querySelectorAll('[data-guest-studio]')) {
    button.addEventListener('click', async event => {
      event.preventDefault();
      const {guestSection} = button.dataset;
      if (guestSection) document.documentElement.dataset.holdTour = 'true';
      enterGuestStudio();
      if (guestSection) (await import('./section-nav.js')).goToSection(guestSection);
    });
  }
}

function showStudio(show) {
  const workspace = $('studio-workspace');
  delete document.documentElement.dataset.boot;
  if (workspace.hidden === !show) return;
  workspace.hidden = !show;
  $('sign-in').hidden = show;
  (show ? $('vault-mfa-home') : $('sign-in-mfa')).append($('vault-mfa'));
  if (show && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

export function showSignInError(error) {
  showStudio(false);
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

async function checkVault(session) {
  const response = await fetch('/api/vault', {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Vault ' + session.access_token},
    body:JSON.stringify({action:'status'}),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
}

function notify(value) {
  vault = value;
  document.dispatchEvent(new CustomEvent('cutline-vault-change', {detail:value}));
}

function compactSnapshot(reel) {
  const snap = {...reel};
  if (typeof snap.caption === 'string' && snap.caption.length > 1000) snap.caption = snap.caption.slice(0, 1000);
  if (Array.isArray(snap.history) && snap.history.length > 20) snap.history = snap.history.slice(-20);
  while (JSON.stringify(snap).length > 7600 && Array.isArray(snap.history) && snap.history.length > 1) {
    snap.history = snap.history.slice(Math.ceil(snap.history.length / 2));
  }
  if (JSON.stringify(snap).length > 7600) delete snap.history;
  return snap;
}

function openStudio(value, text) {
  notify(value);
  $('vault-content').hidden = false;
  try { sessionStorage.removeItem(GUEST_KEY); } catch {}
  delete document.documentElement.dataset.guest;
  $('header-logout').textContent = 'Log out';
  $('header-logout').onclick = () => confirmLogoutRef();
  showStudio(true);
  message(text);
}

// Signing in with Instagram needs no Cutline account. The login itself stays in a cookie
// that page scripts cannot read, so there is no token here: requests are sent without one.
function openInstagramStudio() {
  try { localStorage.setItem(INSTAGRAM_KEY, '1'); } catch {}
  $('vault-login').hidden = true;
  $('auth-mode').hidden = true;
  $('vault-signout').hidden = false;
  openStudio({owner:instagram.owner, kind:'instagram', auth:async () => '', list:async () => [], save:async () => {}},
    'Signed in with Instagram as ' + instagram.accounts.map(account => '@' + account.username).join(', ') + '. Saved Reels stay in this browser.');
}

async function update(session) {
  const attempt = ++generation;
  // Keep the studio on screen while a signed-in session is re-checked (back
  // navigation, SIGNED_IN on tab focus); only the paths below that need the
  // sign-in page switch to it.
  $('sign-in-retry').hidden = true;
  $('vault-login').hidden = !!session;
  $('vault-signout').hidden = !session;
  $('auth-cancel').hidden = !session;
  $('auth-mode').hidden = !!session || !allowSignup;
  $('vault-enroll').hidden = true;
  $('vault-mfa').hidden = true;
  $('vault-mfa').reset();
  $('vault-mfa-secret').hidden = true;
  $('vault-mfa-secret').textContent = '';
  $('vault-content').hidden = true;
  pendingFactor = null;
  notify(undefined);
  if (!session) {
    if (instagram.owner) return openInstagramStudio();
    try { localStorage.removeItem(INSTAGRAM_KEY); } catch {}
    if (guestRequested()) return enterGuestStudio();
    showStudio(false);
    return message(callbackError || 'Choose a sign-in method to open your studio.');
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
    const owner = session.user.id;
    try {
      await checkVault(session);
      writeVaultProfileCache(owner);
    } catch (statusError) {
      if (!readVaultProfileCache(owner)) throw statusError;
    }
    if (attempt !== generation) return;
    const auth = async () => {
      const result = await client.auth.getSession();
      if (result.error || result.data.session?.user.id !== owner) throw Error('Sign in to open your vault.');
      return 'Vault ' + result.data.session.access_token;
    };
    $('vault-enroll').hidden = level.data.nextLevel === 'aal2';
    rememberSignin(session.user);
    openStudio({
      owner, kind:'vault', auth,
      async list() {
        const response = await client.from('cutline_reels').select('snapshot').eq('owner',owner).order('published_date',{ascending:false}).limit(500);
        if (response.error) throw response.error;
        return response.data.map(row => row.snapshot);
      },
      async save(reel) {
        await auth();
        const response = await client.from('cutline_reels').upsert({
          owner, media_id:reel.mediaId, published_date:reel.publishedDate, snapshot:compactSnapshot(reel),
        }, {onConflict:'owner,media_id'});
        if (response.error) throw response.error;
      },
    }, 'Your vault is open. Reels you save are kept in your account.');
  } catch (error) {
    if (attempt === generation) showSignInError(error);
  }
}

function wireLogout() {
  const clearData=$('logout-clear-data');
  async function signOut() {
    const buttons=[$('vault-signout'),$('header-logout'),$('auth-cancel')];
    buttons.forEach(button=>button.disabled=true);
    const owner=vault?.owner,everything=clearData.checked;
    try {
      // Only the server can clear the Instagram cookie, so a failure here stops the log out.
      if(instagram.owner)await instagramSignOut();
      if(client){
        const {error}=await client.auth.signOut({scope:'local'});
        if(error)console.warn('Server did not confirm the log out; the session is removed from this browser.');
      }
      message(everything?'Removing your data from this browser…':'Logging out…');
      await clearAndLeave({everything,owner});
    }catch(error){message('Could not log out. Please retry.');}
    finally{buttons.forEach(button=>button.disabled=false);}
  }
  const logoutDialog=$('logout-confirm');
  const describeLogout=()=>{$('logout-proceed').textContent=clearData.checked?'Log out and clear':'Log out';};
  clearData.onchange=describeLogout;
  const confirmLogout=confirmLogoutRef=()=>{
    clearData.checked=true;describeLogout();
    logoutDialog.showModal();
    $('logout-cancel').focus();
  };
  $('logout-cancel').onclick=()=>logoutDialog.close();
  $('logout-proceed').onclick=async()=>{
    $('logout-proceed').disabled=true;
    await signOut();
    $('logout-proceed').disabled=false;
    logoutDialog.close();
  };
  $('auth-cancel').onclick=confirmLogout;
  $('vault-signout').onclick=confirmLogout;
  $('header-logout').onclick=confirmLogout;
}

export async function startVault() {
  const signedOut = takeSignedOutMessage();
  leaveWhenSignedOutElsewhere();
  forgetWindsor();
  wireGuestButtons();
  $('sign-in-retry').onclick = () => location.reload();
  const local = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  let config = {};
  const signedInWithInstagram = instagramSignIn();
  wireLogout();
  try {
    const response = await fetch('/api/vault', {cache:'no-store'});
    if (!response.ok && !(local && response.status === 404)) throw Error('Could not check vault availability.');
    config = response.ok ? await response.json() : {};
    if (config.url) writeVaultConfigCache(config);
  } catch (err) {
    const cachedConfig = readVaultConfigCache();
    instagram = await signedInWithInstagram;
    if (!cachedConfig && !instagram.configured) throw err;
    config = cachedConfig || {};
  }
  instagram = await signedInWithInstagram;
  $('instagram-sign-in').hidden = !instagram.configured;
  $('sample-insights').hidden = !instagram.configured;
  if (instagram.configured) $('instagram-sign-in-note').textContent = INVITE_ONLY + ' It needs to be an Instagram Business or Creator account. It is free to switch in the Instagram app.'
    // Meta's login can get stuck on phones. A connection made on a computer is kept in the Cutline account.
    + (matchMedia('(pointer: coarse)').matches ? ' If Instagram doesn’t bring you back here, sign in with Google or GitHub instead and connect Instagram once on a computer. It then works on your phone too.' : '');
  callbackError = instagramResultText() || signedOut;
  if (!config.url && instagram.configured) return update(null);
  if (!config.url && !local) {
    if (guestRequested()) return enterGuestStudio();
    throw Error('Sign-in is awaiting provider setup.');
  }
  if (!config.url) {
    message('Account vault setup is pending. Reels saved here are available on this browser.');
    $('vault-content').hidden = false;
    showStudio(true);
    return;
  }
  const supabase = await loadSupabase();
  client = supabase.createClient(config.url, config.publishableKey, {
    auth:{flowType:'pkce', storageKey:'cutline-vault-auth', storage:window.localStorage, persistSession:true, autoRefreshToken:true, detectSessionInUrl:false},
  });
  if (!config.providers?.length && !instagram.configured) throw Error('Sign-in is awaiting provider setup.');
  async function signIn(provider, email) {
    const buttons=[...$('vault-login').querySelectorAll('button'), ...$('recent-signins').querySelectorAll('button')];
    buttons.forEach(item=>item.disabled=true);
    callbackError=null;
    message('Opening '+(provider==='github'?'GitHub':'Google')+'…');
    try {
      localStorage.setItem('cutline-auth-check','1');localStorage.removeItem('cutline-auth-check');
      const options={redirectTo:location.origin+'/#live-insights'};
      if (provider==='google' && email) options.queryParams={login_hint:email};
      const {error}=await client.auth.signInWithOAuth({provider,options});
      if(error)throw error;
    } catch(error) {
      message(error?.name==='SecurityError'?'Allow site storage in this browser to sign in securely.':authError(error));
      buttons.forEach(item=>item.disabled=false);
    }
  }
  function renderRecentSignins() {
    const container=$('recent-signins');
    container.replaceChildren();
    const accounts=readRecentSignins().filter(account=>config.providers?.includes(account.provider));
    container.hidden=!accounts.length;
    if(accounts.length){const title=document.createElement('p');title.className='small';title.textContent='Used on this device';container.append(title);}
    for (const account of accounts) {
      const button=document.createElement('button');
      button.type='button';
      button.className='button';
      button.textContent=`Continue with ${account.provider==='github'?'GitHub':'Google'} · ${account.email}`;
      button.onclick=()=>signIn(account.provider,account.email);
      container.append(button);
    }
  }
  renderRecentSignins();
  for (const button of $('vault-login').querySelectorAll('[data-provider]')) {
    button.hidden = !config.providers?.includes(button.dataset.provider);
    button.onclick = () => signIn(button.dataset.provider);
  }
  allowSignup=config.allowSignup!==false && Boolean(config.providers?.length);
  $('auth-mode').hidden=!allowSignup;
  $('auth-mode').onclick=()=>{
    authMode=authMode==='signin'?'signup':'signin';
    $('sign-in-heading').textContent=authMode==='signup'?'Create your Cutline account':'Sign in to your studio';
    $('auth-mode').textContent=authMode==='signup'?'Already have an account? Sign in':'New to Cutline? Create an account';
    $('auth-explanation').textContent=authMode==='signup'?'Choose a provider below to create your account. No separate Cutline password is needed.':'Use the same provider you used before. Your first successful provider sign-in creates an account if sign-ups are enabled.';
    for(const button of $('vault-login').querySelectorAll('[data-provider]'))button.textContent=(authMode==='signup'?'Sign up with ':'Sign in with ')+(button.dataset.provider==='github'?'GitHub':'Google');
  };
  $('auth-provider-note').textContent=!config.providers?.includes('github')||config.providers.includes('google')?'':'Google sign-in is not available yet. GitHub is ready to use.';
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
    const button=event.currentTarget.querySelector('button');button.disabled=true;
    try {
      const {error}=await client.auth.mfa.challengeAndVerify({factorId:pendingFactor,code:event.currentTarget.elements.code.value});
      if(error)throw error;
      const {data,error:sessionError}=await client.auth.getSession();
      if(sessionError)throw sessionError;
      await update(data.session);
    }catch(error){message('Could not verify that code. Check your authenticator and try again.');}
    finally{button.disabled=false;}

  };
  const callback=callbackState(location.href);
  callbackError=callback.error||callbackError;
  if(callback.code&&!callback.error){
    message('Finishing your sign-in…');
    try{const {error}=await client.auth.exchangeCodeForSession(callback.code);if(error)throw error;}
    catch(error){callbackError=authError(error);}
  }
  if(callback.code||callback.error)history.replaceState(null,'',callback.cleanUrl);
  client.auth.onAuthStateChange((event,session) => {
    if (event !== 'TOKEN_REFRESHED' && event !== 'USER_UPDATED') setTimeout(() => update(session), 0);
  });
}
