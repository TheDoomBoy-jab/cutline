// playwright-core is loaded on first use, so the pure helpers below (and the
// test suite) work on a fresh clone without `npm ci --prefix music-worker`.
async function loadChromium() {
  try {
    return (await import('playwright-core')).chromium;
  } catch (error) {
    if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    throw Error('playwright-core is not installed. Run `npm ci --prefix music-worker` first.');
  }
}

export function brightDataEndpoint(username, password) {
  if (!username || !password || /[\r\n]/.test(username + password))
    throw Error('Set both Bright Data Browser API zone credentials.');
  const url = new URL('wss://brd.superproxy.io:9222');
  url.username = username;
  url.password = password;
  return url.href;
}

export function browserMode(env = process.env) {
  const username = env.BRIGHTDATA_BROWSER_USERNAME || '';
  const password = env.BRIGHTDATA_BROWSER_PASSWORD || '';
  if (username || password) return {mode:'brightdata',endpoint:brightDataEndpoint(username,password)};
  return {mode:'local'};
}

export async function openRemotePage(endpoint, signal = null) {
  if (signal?.aborted) throw Error('Music job cancelled.');
  const chromium = await loadChromium();
  const browser = await chromium.connectOverCDP(endpoint, {timeout: 20000});
  try {
    if (signal?.aborted) throw Error('Music job cancelled.');
    const page = await browser.newPage({acceptDownloads:true});
    return {page,close:()=>browser.close()};
  } catch (error) {
    await browser.close().catch(()=>{});
    throw error;
  }
}

export async function waitForLucida(page, mode) {
  const challenge = /(Just a moment|security verification)/i;
  if (mode === 'brightdata' && challenge.test(await page.title().catch(()=>''))) {
    try {
      const client = await page.context().newCDPSession(page);
      await client.send('Captcha.solve',{detectTimeout:20000});
      await client.detach();
    } catch { /* Browser API also solves challenges automatically. */ }
  }
  try {
    await page.waitForFunction(pattern=>!new RegExp(pattern,'i').test(document.title),challenge.source,
      {timeout:mode==='brightdata'?24000:12000});
  } catch {
    throw Error(mode==='brightdata'
      ? 'Bright Data could not clear Lucida verification. Check the Browser API zone and retry.'
      : 'Lucida needs browser verification. Complete it in the worker browser and retry.');
  }
}

export async function waitForTrackResults(page, timeout=12000) {
  try {
    await page.locator('a[href^="/?url="] h1').first().waitFor({timeout});
  } catch(error) {
    if (!/Timeout/i.test(error?.message || '')) throw error;
    throw Error('Lucida did not finish loading track results. Try the search again or choose another source.');
  }
}
