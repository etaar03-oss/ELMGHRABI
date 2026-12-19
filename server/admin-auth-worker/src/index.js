// ELMGHRABI Cloud — Zero-Dependency Secure Admin Password Worker (Cloudflare Workers Free Tier)
// Security guarantees:
// 1. Strict Origin CORS allowlist (no wildcard '*')
// 2. Cryptographic RS256 verification of caller's Firebase ID Token against Google's official JWKS
// 3. Server-side Super Admin email allowlist + active Identity Toolkit user verification
// 4. Protects Super Admin accounts from being overwritten by target lookup guard
// 5. Private Service Account key stays strictly in encrypted Worker Secrets (FIREBASE_SERVICE_ACCOUNT_JSON)

const DEFAULT_PROJECT_ID = 'elmghrabi-fb8fa';
const DEFAULT_ADMIN_EMAILS = [
  'admin@elmghrabi.com',
  'etaar03@gmail.com',
  'mostafaz89970@gmail.com',
];
const DEFAULT_ALLOWED_ORIGINS = [
  'https://elmghrabi-cloud.web.app',
  'https://elmghrabi-fb8fa.web.app',
  'https://etaar03-oss.github.io',
];
const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

const jwksMemoryCache = { expiresAt: 0, keys: [] };

function b64UrlToUint8Array(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function uint8ArrayToB64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function textToB64Url(str) {
  return uint8ArrayToB64Url(new TextEncoder().encode(str));
}

function parseJsonB64Url(seg) {
  const bytes = b64UrlToUint8Array(seg);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function pemToArrayBuffer(pem) {
  const body = String(pem || '')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function getAllowedOrigins(env) {
  const extra = String(env?.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]);
}

function getAllowedAdminEmails(env) {
  const extra = String(env?.ALLOWED_ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...extra]);
}

function buildSecurityHeaders(origin, allowed) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };
  if (allowed && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

function jsonResponse(body, status, origin, allowed) {
  return new Response(JSON.stringify(body), {
    status,
    headers: buildSecurityHeaders(origin, allowed),
  });
}

async function fetchGoogleJwks(fetchFn, nowMs) {
  if (jwksMemoryCache.keys.length > 0 && nowMs < jwksMemoryCache.expiresAt) {
    return jwksMemoryCache.keys;
  }
  const res = await fetchFn(GOOGLE_JWKS_URL);
  if (!res.ok) throw new Error('Failed to load Google public JWKS');
  const cc = res.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300000;
  const data = await res.json();
  if (!Array.isArray(data?.keys)) throw new Error('Malformed JWKS response');
  jwksMemoryCache.keys = data.keys;
  jwksMemoryCache.expiresAt = nowMs + Math.max(60000, ttlMs);
  return data.keys;
}

export async function verifyFirebaseIdToken(token, env, deps = {}) {
  const fetchFn = deps.fetchFn || fetch;
  const nowSec = deps.nowSec ?? Math.floor(Date.now() / 1000);
  const projectId = env?.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;

  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');
  const [headerSeg, payloadSeg, sigSeg] = parts;

  const header = parseJsonB64Url(headerSeg);
  const payload = parseJsonB64Url(payloadSeg);
  if (header?.alg !== 'RS256' || !header?.kid) {
    throw new Error('Unsupported JWT algorithm or missing kid');
  }

  const keys = deps.jwksKeys || (await fetchGoogleJwks(fetchFn, nowSec * 1000));
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Public key not found for token kid');

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signingInput = new TextEncoder().encode(`${headerSeg}.${payloadSeg}`);
  const signature = b64UrlToUint8Array(sigSeg);
  const validSig = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signingInput);
  if (!validSig) throw new Error('Invalid token signature');

  if (payload.aud !== projectId) throw new Error('Invalid token audience');
  if (payload.iss !== `https://securetoken.googleapis.com/${projectId}`) {
    throw new Error('Invalid token issuer');
  }
  if (!payload.sub || typeof payload.sub !== 'string') throw new Error('Missing token subject');
  if (Number(payload.exp || 0) <= nowSec) throw new Error('Token expired');
  if (Number(payload.iat || 0) > nowSec + 300) throw new Error('Token issued in the future');
  if (Number(payload.auth_time || 0) > nowSec + 300) throw new Error('Invalid auth_time');

  return payload;
}

async function getGoogleAccessToken(serviceAccount, fetchFn = fetch, nowSec = Math.floor(Date.now() / 1000)) {
  const header = textToB64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = textToB64Url(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/identitytoolkit',
      aud: GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 300,
    })
  );
  const unsigned = `${header}.${claimSet}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(serviceAccount.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned)
  );
  const assertion = `${unsigned}.${uint8ArrayToB64Url(new Uint8Array(sigBuf))}`;

  const tokenRes = await fetchFn(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error('Failed to obtain Google Identity Toolkit access token');
  }
  return tokenJson.access_token;
}

async function lookupUsers(projectId, accessToken, queryObj, fetchFn = fetch) {
  const res = await fetchFn(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(queryObj),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Account lookup failed');
  return Array.isArray(data.users) ? data.users : [];
}

async function updateUserPassword(projectId, accessToken, localId, password, fetchFn = fetch) {
  const res = await fetchFn(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:update`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ localId, password }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Password update failed');
  return data;
}

export async function handleAdminAuthRequest(request, env = {}, deps = {}) {
  const fetchFn = deps.fetchFn || fetch;
  const origin = request.headers.get('Origin') || '';
  const allowedOrigins = getAllowedOrigins(env);
  const isOriginAllowed = Boolean(origin && allowedOrigins.has(origin));

  if (request.method === 'OPTIONS') {
    if (!isOriginAllowed) return jsonResponse({ error: 'Origin forbidden' }, 403, origin, false);
    return new Response(null, { status: 204, headers: buildSecurityHeaders(origin, true) });
  }

  if (!isOriginAllowed) {
    return jsonResponse({ error: 'Forbidden origin' }, 403, origin, false);
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, origin, true);
  }

  const projectId = env?.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const saRaw = env?.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!saRaw) {
    return jsonResponse({ error: 'Server secret FIREBASE_SERVICE_ACCOUNT_JSON is not configured' }, 500, origin, true);
  }

  let serviceAccount;
  try {
    serviceAccount = typeof saRaw === 'string' ? JSON.parse(saRaw) : saRaw;
    if (!serviceAccount?.client_email || !serviceAccount?.private_key) {
      throw new Error('Incomplete service account');
    }
  } catch {
    return jsonResponse({ error: 'Invalid service account secret configuration' }, 500, origin, true);
  }

  const authHeader = request.headers.get('Authorization') || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!bearerMatch) {
    return jsonResponse({ error: 'Missing Authorization Bearer token' }, 401, origin, true);
  }

  let claims;
  try {
    claims = await verifyFirebaseIdToken(bearerMatch[1].trim(), env, deps);
  } catch (err) {
    return jsonResponse({ error: `Unauthorized: ${err?.message || 'Invalid token'}` }, 401, origin, true);
  }

  const adminAllowlist = getAllowedAdminEmails(env);
  const callerEmail = String(claims.email || '').trim().toLowerCase();
  if (!callerEmail || !adminAllowlist.has(callerEmail)) {
    return jsonResponse({ error: 'Forbidden: Super Admin privileges required' }, 403, origin, true);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, origin, true);
  }

  const targetUid = String(body?.targetUid || '').trim();
  const targetEmail = String(body?.targetEmail || '').trim().toLowerCase();
  const newPassword = String(body?.newPassword || '');

  if (!targetUid && !targetEmail) {
    return jsonResponse({ error: 'targetUid or targetEmail is required' }, 400, origin, true);
  }
  if (!newPassword.trim() || newPassword.length < 6 || newPassword.length > 128) {
    return jsonResponse({ error: 'Password must be between 6 and 128 characters' }, 400, origin, true);
  }

  try {
    const accessToken = await getGoogleAccessToken(serviceAccount, fetchFn, deps.nowSec);

    // Double-check caller in live Firebase Auth
    const callerUsers = await lookupUsers(projectId, accessToken, { localId: [claims.sub] }, fetchFn);
    const callerAccount = callerUsers[0];
    if (
      !callerAccount ||
      callerAccount.disabled ||
      String(callerAccount.email || '').trim().toLowerCase() !== callerEmail
    ) {
      return jsonResponse({ error: 'Forbidden: Caller account invalid or disabled' }, 403, origin, true);
    }

    // Resolve target subscriber user in Firebase Auth
    let targetUser = null;
    if (targetUid) {
      const byUid = await lookupUsers(projectId, accessToken, { localId: [targetUid] }, fetchFn);
      targetUser = byUid[0] || null;
    }
    if (!targetUser && targetEmail) {
      const byEmail = await lookupUsers(projectId, accessToken, { email: [targetEmail] }, fetchFn);
      targetUser = byEmail[0] || null;
    }
    if (!targetUser) {
      return jsonResponse({ error: 'Target subscriber account was not found in Firebase Auth' }, 404, origin, true);
    }

    const resolvedTargetEmail = String(targetUser.email || '').trim().toLowerCase();
    if (resolvedTargetEmail && adminAllowlist.has(resolvedTargetEmail)) {
      return jsonResponse(
        { error: 'Forbidden: Cannot overwrite another Super Admin account password via subscriber endpoint' },
        403,
        origin,
        true
      );
    }

    await updateUserPassword(projectId, accessToken, targetUser.localId, newPassword, fetchFn);
    return jsonResponse(
      {
        ok: true,
        uid: targetUser.localId,
        email: targetUser.email || targetEmail,
        updatedAt: new Date().toISOString(),
      },
      200,
      origin,
      true
    );
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Internal password update failure' }, 500, origin, true);
  }
}

export default {
  fetch(request, env) {
    return handleAdminAuthRequest(request, env);
  },
};
