import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { handleAdminAuthRequest } from '../src/index.js';

function toB64Url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generateRsaPair(kid) {
  const pair = await crypto.webcrypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const jwk = await crypto.webcrypto.subtle.exportKey('jwk', pair.publicKey);
  jwk.kid = kid;
  jwk.alg = 'RS256';
  jwk.use = 'sig';
  const pkcs8 = await crypto.webcrypto.subtle.exportKey('pkcs8', pair.privateKey);
  const b64 = Buffer.from(pkcs8).toString('base64').match(/.{1,64}/g).join('\n');
  const pem = `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----`;
  return { privateKey: pair.privateKey, jwk, pem };
}

async function signJwt(privateKey, header, payload) {
  const h = toB64Url(JSON.stringify(header));
  const p = toB64Url(JSON.stringify(payload));
  const sig = await crypto.webcrypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(`${h}.${p}`)
  );
  return `${h}.${p}.${toB64Url(sig)}`;
}

async function runTests() {
  const idKey = await generateRsaPair('test-kid-1');
  const rogueKey = await generateRsaPair('test-kid-1');
  const saKey = await generateRsaPair('sa-kid-1');
  const nowSec = 1766180000;

  const env = {
    FIREBASE_PROJECT_ID: 'elmghrabi-fb8fa',
    FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({
      client_email: 'firebase-adminsdk@elmghrabi-fb8fa.iam.gserviceaccount.com',
      private_key: saKey.pem,
    }),
  };

  let lastUpdatePayload = null;
  const mockFetch = async (url, opts = {}) => {
    if (url.includes('oauth2.googleapis.com/token')) {
      return new Response(JSON.stringify({ access_token: 'mock-google-token' }), { status: 200 });
    }
    if (url.includes('accounts:lookup')) {
      const q = JSON.parse(opts.body);
      if (q.localId?.[0] === 'admin-uid-1') {
        return new Response(
          JSON.stringify({ users: [{ localId: 'admin-uid-1', email: 'etaar03@gmail.com', disabled: false }] }),
          { status: 200 }
        );
      }
      if (q.localId?.[0] === 'user-uid-1' || q.email?.[0] === 'sub@example.com') {
        return new Response(
          JSON.stringify({ users: [{ localId: 'user-uid-1', email: 'sub@example.com', disabled: false }] }),
          { status: 200 }
        );
      }
      if (q.localId?.[0] === 'other-admin-uid') {
        return new Response(
          JSON.stringify({ users: [{ localId: 'other-admin-uid', email: 'admin@elmghrabi.com', disabled: false }] }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ users: [] }), { status: 200 });
    }
    if (url.includes('accounts:update')) {
      lastUpdatePayload = JSON.parse(opts.body);
      return new Response(JSON.stringify({ localId: lastUpdatePayload.localId }), { status: 200 });
    }
    throw new Error('Unexpected fetch url: ' + url);
  };

  const deps = { fetchFn: mockFetch, jwksKeys: [idKey.jwk], nowSec };

  const makeToken = (overrides = {}, key = idKey.privateKey) =>
    signJwt(
      key,
      { alg: 'RS256', kid: 'test-kid-1' },
      {
        aud: 'elmghrabi-fb8fa',
        iss: 'https://securetoken.googleapis.com/elmghrabi-fb8fa',
        sub: 'admin-uid-1',
        email: 'etaar03@gmail.com',
        iat: nowSec - 60,
        auth_time: nowSec - 60,
        exp: nowSec + 3600,
        ...overrides,
      }
    );

  // 1. Valid Super Admin request succeeds and calls accounts:update
  const validJwt = await makeToken();
  const r1 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://elmghrabi-cloud.web.app', Authorization: `Bearer ${validJwt}` },
      body: JSON.stringify({ targetUid: 'user-uid-1', targetEmail: 'sub@example.com', newPassword: 'NewPass@2026' }),
    }),
    env,
    deps
  );
  assert.equal(r1.status, 200);
  const d1 = await r1.json();
  assert.equal(d1.ok, true);
  assert.deepEqual(lastUpdatePayload, { localId: 'user-uid-1', password: 'NewPass@2026' });
  assert.equal(r1.headers.get('Access-Control-Allow-Origin'), 'https://elmghrabi-cloud.web.app');

  // 2. Evil origin blocked (403)
  const r2 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://evil.example.com', Authorization: `Bearer ${validJwt}` },
      body: JSON.stringify({ targetUid: 'user-uid-1', newPassword: 'NewPass@2026' }),
    }),
    env,
    deps
  );
  assert.equal(r2.status, 403);

  // 3. Forged JWT signature blocked (401)
  const forgedJwt = await makeToken({}, rogueKey.privateKey);
  const r3 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://elmghrabi-cloud.web.app', Authorization: `Bearer ${forgedJwt}` },
      body: JSON.stringify({ targetUid: 'user-uid-1', newPassword: 'NewPass@2026' }),
    }),
    env,
    deps
  );
  assert.equal(r3.status, 401);

  // 4. Expired token blocked (401)
  const expJwt = await makeToken({ exp: nowSec - 10 });
  const r4 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://elmghrabi-cloud.web.app', Authorization: `Bearer ${expJwt}` },
      body: JSON.stringify({ targetUid: 'user-uid-1', newPassword: 'NewPass@2026' }),
    }),
    env,
    deps
  );
  assert.equal(r4.status, 401);

  // 5. Non-admin caller blocked (403)
  const nonAdminJwt = await makeToken({ email: 'subscriber@gmail.com' });
  const r5 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://elmghrabi-cloud.web.app', Authorization: `Bearer ${nonAdminJwt}` },
      body: JSON.stringify({ targetUid: 'user-uid-1', newPassword: 'NewPass@2026' }),
    }),
    env,
    deps
  );
  assert.equal(r5.status, 403);

  // 6. Overwriting another Super Admin account blocked (403)
  const r6 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://elmghrabi-cloud.web.app', Authorization: `Bearer ${validJwt}` },
      body: JSON.stringify({ targetUid: 'other-admin-uid', newPassword: 'NewPass@2026' }),
    }),
    env,
    deps
  );
  assert.equal(r6.status, 403);

  // 7. Weak password rejected (400)
  const r7 = await handleAdminAuthRequest(
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { Origin: 'https://elmghrabi-cloud.web.app', Authorization: `Bearer ${validJwt}` },
      body: JSON.stringify({ targetUid: 'user-uid-1', newPassword: '123' }),
    }),
    env,
    deps
  );
  assert.equal(r7.status, 400);

  console.log('PASS all 7 cryptographic & authorization security tests');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
