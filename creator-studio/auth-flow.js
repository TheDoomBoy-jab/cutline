// OAuth callbacks contain short-lived credentials: remove them after handling.
export function callbackState(href) {
  const url=new URL(href),fragment=new URLSearchParams(url.hash.slice(1));
  const error=url.searchParams.get('error')||fragment.get('error');
  const code=url.searchParams.get('code');
  for(const key of ['code','error','error_code','error_description'])url.searchParams.delete(key);
  if(fragment.has('error')||fragment.has('access_token')||fragment.has('refresh_token'))url.hash='';
  return {code,error:error ? (error==='access_denied'?'Sign-in was cancelled. Choose a provider to try again.':'Sign-in could not be completed. Please try again.') : null,cleanUrl:url.pathname+url.search+url.hash};
}
export function authError(error) {
  const text=String(error?.message||'');
  if(/code verifier|pkce|flow state|expired|invalid.*code/i.test(text))return 'This sign-in link expired or was opened in another browser. Start sign-in again in this tab.';
  if(/fetch|network|timeout/i.test(text))return 'Could not reach sign-in. Check your connection and try again.';
  return 'Could not finish signing in. Please try again.';
}
