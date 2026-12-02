import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../creator-studio/api/vault.js';

test('the public vault only advertises enabled OAuth providers and omits the encryption key', async t => {
  const url = 'https://example.supabase.co';
  const publishableKey = 'sb_publishable_test';
  for (const [name, value] of Object.entries({
    CUTLINE_SUPABASE_URL:url,
    CUTLINE_SUPABASE_PUBLISHABLE_KEY:publishableKey,
    CUTLINE_VAULT_KEY:Buffer.alloc(32,1).toString('base64url'),
  })) {
    const original = process.env[name];
    process.env[name] = value;
    t.after(() => { if (original === undefined) delete process.env[name]; else process.env[name] = original; });
  }

  let external = {github:false, google:false, facebook:true};
  t.mock.method(globalThis, 'fetch', async (requested, options) => {
    assert.equal(requested, url + '/auth/v1/settings');
    assert.deepEqual(options.headers, {apikey:publishableKey});
    return Response.json({external});
  });
  async function config() {
    let result;
    await handler({method:'GET'}, {
      writeHead(status) { assert.equal(status,200); },
      end(response) { result = JSON.parse(response); },
    });
    return result;
  }
  assert.deepEqual(await config(), {configured:false});
  external = {...external, github:true};
  assert.deepEqual(await config(), {url,publishableKey,providers:['github'],allowSignup:true});
});
