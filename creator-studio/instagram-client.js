async function send(path, {vault, params = {}, body, signal, fetchImpl = fetch}) {
  const auth = await vault?.auth();
  const response = await fetchImpl('/api/instagram/' + path + '?' + new URLSearchParams(params), {
    method:body ? 'POST' : 'GET', cache:'no-store',
    headers:{...(auth ? {Authorization:auth} : {}), ...(body ? {'Content-Type':'application/json'} : {})},
    body:body ? JSON.stringify(body) : undefined,
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Instagram could not complete this request.');
  return data;
}

export const requestInstagram = (vault, params, body, signal) => send('account-reels', {vault, params, body, signal});
export const publishReel = (vault, body) => send('publish', {vault, body});
export const listPosts = (vault, account) => send('insights', {vault, params:{account}});
export const findSounds = (vault, {account, type = 'music', query = ''}, signal) =>
  send('sounds', {vault, params:{account, type, query}, signal}).then(({tracks}) => tracks);

/** The Instagram sign-in in this browser, or null. Works on the sign-in page, before any account. */
export async function instagramSignIn() {
  try {
    const {configured, owner, accounts} = await send('account-reels', {params:{action:'connections'}});
    return {configured:Boolean(configured), owner:owner || null, accounts:accounts || []};
  } catch { return {configured:false, owner:null, accounts:[]}; }
}

export const instagramSignOut = () => send('account-reels', {params:{action:'connections'}, body:{action:'logout'}});

export function goToInstagram(address) {
  const url = new URL(address);
  if (['https://www.instagram.com','https://www.facebook.com'].includes(url.origin)) location.assign(url);
}

/** What Instagram's login page came back with (?instagram=…), read once and taken out of the address. */
let result;
export function takeInstagramResult() {
  if (result === undefined) {
    const url = new URL(location.href);
    result = url.searchParams.get('instagram') || '';
    if (result) {
      document.documentElement.dataset.holdTour = 'true';
      url.searchParams.delete('instagram');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }
  return result;
}

/** Meta lets only people added to Cutline's app connect. Say so before anyone leaves for Instagram. */
export const INVITE_ONLY = 'Connecting Instagram is invite-only: only accounts already added to Cutline can finish the login.';

const RESULTS = {
  permission:'Instagram connected, but without Insights. Connect again and allow every permission.',
  'no-account':'No Business or Creator account was shared. Switch your Instagram to one of those, then connect again.',
  cancelled:'Instagram login was cancelled.',
  refused:'Instagram refused this login. Connecting is invite-only: only accounts added to Cutline can finish it.',
  'other-browser':'Instagram opened in a different app or browser, so the login could not finish here. Open Cutline in the browser you want to use, sign in to instagram.com there, then try again.',
  expired:'That Instagram login expired. Try again.',
  failed:'Instagram could not finish the login. Try again.',
};
/** What to tell the creator after a login that did not work, or '' if it worked. */
export const instagramResultText = () => ['', 'signed-in', 'finish'].includes(takeInstagramResult()) ? '' : RESULTS[takeInstagramResult()] || '';
