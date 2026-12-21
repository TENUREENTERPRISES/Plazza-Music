interface R2ObjectBodyLike {
  body: ReadableStream<Uint8Array>;
  etag: string;
  httpMetadata?: { contentType?: string };
  json<T = unknown>(): Promise<T>;
  text(): Promise<string>;
}

interface R2BucketLike {
  get(key: string): Promise<R2ObjectBodyLike | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string | ReadableStream<Uint8Array>,
    options?: {
      httpMetadata?: { contentType?: string; cacheControl?: string };
      customMetadata?: Record<string, string>;
    },
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export interface Env {
  OTA_BUCKET: R2BucketLike;
  OTA_PUBLISH_TOKEN: string;
  ALLOWED_APP_ID: string;
  DEFAULT_CHANNEL: string;
}

interface ReleaseRecord {
  version: string;
  channel: string;
  appId: string;
  bundleKey: string;
  sha256: string;
  sizeBytes: number;
  minNativeVersion: string;
  commitSha: string;
  releasedAt: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, X-Bundle-Sha256, X-Bundle-Version, X-Channel, X-Min-Native-Version, X-Commit-Sha',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function logEvent(level: 'info' | 'warn' | 'error', event: string, data: Record<string, unknown> = {}) {
  const payload = JSON.stringify({ level, event, ts: new Date().toISOString(), ...data });
  if (level === 'error') console.error(payload);
  else if (level === 'warn') console.warn(payload);
  else console.log(payload);
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function isAuthorized(request: Request, env: Env): boolean {
  if (!env.OTA_PUBLISH_TOKEN) return false;
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  return timingSafeEqual(token, env.OTA_PUBLISH_TOKEN);
}

function sanitizeChannel(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw || fallback).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return cleaned || fallback;
}

function sanitizeVersion(raw: string | null | undefined): string {
  return (raw || '').trim().replace(/[^a-zA-Z0-9._-]/g, '');
}

/**
 * Simple semver comparison for numeric prefixes (e.g. "1.0.0" vs "1.2.0").
 * Returns -1 if a < b, 0 if equal, 1 if a > b.
 */
function compareNativeVersion(a: string, b: string): number {
  const pa = a.split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va < vb) return -1;
    if (va > vb) return 1;
  }
  return 0;
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const arr = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < arr.length; i += 1) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function getManifest(env: Env, channel: string): Promise<ReleaseRecord | null> {
  const obj = await env.OTA_BUCKET.get(`manifests/${channel}.json`);
  if (!obj) return null;
  try {
    return await obj.json<ReleaseRecord>();
  } catch {
    return null;
  }
}

async function getHistory(env: Env, channel: string): Promise<ReleaseRecord[]> {
  const obj = await env.OTA_BUCKET.get(`history/${channel}.json`);
  if (!obj) return [];
  try {
    const parsed = await obj.json<ReleaseRecord[]>();
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Health check
    if (path === '/health' && request.method === 'GET') {
      return jsonResponse({ ok: true, service: 'plazza-ota', appId: env.ALLOWED_APP_ID });
    }

    // Serve immutable versioned zip bundles directly from R2
    if (path.startsWith('/bundles/') && request.method === 'GET') {
      const fileName = path.slice('/bundles/'.length);
      if (!fileName || fileName.includes('..') || !fileName.endsWith('.zip')) {
        return jsonResponse({ error: 'Invalid bundle path' }, 400);
      }
      const obj = await env.OTA_BUCKET.get(`bundles/${fileName}`);
      if (!obj) {
        return jsonResponse({ error: 'Bundle not found' }, 404);
      }
      return new Response(obj.body, {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Cache-Control': 'public, max-age=31536000, immutable',
          ETag: obj.etag,
          ...CORS_HEADERS,
        },
      });
    }

    // Client update check (supports GET query params or POST JSON body)
    if (path === '/update' && (request.method === 'GET' || request.method === 'POST')) {
      let body: Record<string, unknown> = {};
      if (request.method === 'POST') {
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          body = {};
        }
      }

      const appId = String(url.searchParams.get('appId') || body.app_id || body.appId || '');
      if (appId && appId !== env.ALLOWED_APP_ID) {
        return jsonResponse({ error: 'Unknown app ID' }, 403);
      }

      const channel = sanitizeChannel(
        url.searchParams.get('channel') || String(body.channel || ''),
        env.DEFAULT_CHANNEL,
      );
      const currentVersion = sanitizeVersion(
        url.searchParams.get('version') ||
          String(body.version_name || body.version || ''),
      );
      const nativeVersion = sanitizeVersion(
        url.searchParams.get('nativeVersion') ||
          String(body.version_build || body.nativeVersion || '1.0.0'),
      );

      const latest = await getManifest(env, channel);
      if (!latest) {
        return jsonResponse({ updateAvailable: false, message: 'No releases published yet' });
      }

      // Never ship a web bundle that requires a newer native iOS binary
      if (
        latest.minNativeVersion &&
        compareNativeVersion(nativeVersion, latest.minNativeVersion) < 0
      ) {
        logEvent('info', 'update_skipped_native_incompatible', {
          channel,
          nativeVersion,
          minNativeVersion: latest.minNativeVersion,
        });
        return jsonResponse({
          updateAvailable: false,
          message: 'Native app update required',
          minNativeVersion: latest.minNativeVersion,
        });
      }

      if (currentVersion && currentVersion === latest.version) {
        return jsonResponse({
          updateAvailable: false,
          version: latest.version,
          message: 'Already on latest version',
        });
      }

      const bundleUrl = `${url.origin}/${latest.bundleKey}`;
      logEvent('info', 'update_offered', {
        channel,
        from: currentVersion || 'builtin',
        to: latest.version,
        nativeVersion,
      });

      return jsonResponse({
        updateAvailable: true,
        version: latest.version,
        url: bundleUrl,
        checksum: latest.sha256,
        sha256: latest.sha256,
        sizeBytes: latest.sizeBytes,
        minNativeVersion: latest.minNativeVersion,
        commitSha: latest.commitSha,
        releasedAt: latest.releasedAt,
      });
    }

    // Authenticated publish endpoint (called by GitHub Actions on push to main)
    if (path === '/admin/publish' && request.method === 'PUT') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const version = sanitizeVersion(request.headers.get('X-Bundle-Version'));
      const channel = sanitizeChannel(
        request.headers.get('X-Channel'),
        env.DEFAULT_CHANNEL,
      );
      const minNativeVersion =
        sanitizeVersion(request.headers.get('X-Min-Native-Version')) || '1.0.0';
      const commitSha = (request.headers.get('X-Commit-Sha') || '').trim().slice(0, 40);
      const expectedSha = (request.headers.get('X-Bundle-Sha256') || '')
        .trim()
        .toLowerCase();

      if (!version) {
        return jsonResponse({ error: 'Missing X-Bundle-Version header' }, 400);
      }

      const bytes = await request.arrayBuffer();
      if (bytes.byteLength === 0) {
        return jsonResponse({ error: 'Empty bundle payload' }, 400);
      }

      const actualSha = await sha256Hex(bytes);
      if (expectedSha && expectedSha !== actualSha) {
        logEvent('error', 'publish_checksum_mismatch', {
          version,
          expectedSha,
          actualSha,
        });
        return jsonResponse(
          { error: 'SHA-256 checksum mismatch', expectedSha, actualSha },
          400,
        );
      }

      const bundleKey = `bundles/${version}.zip`;
      await env.OTA_BUCKET.put(bundleKey, bytes, {
        httpMetadata: {
          contentType: 'application/zip',
          cacheControl: 'public, max-age=31536000, immutable',
        },
        customMetadata: {
          version,
          sha256: actualSha,
          channel,
          commitSha,
        },
      });

      const previous = await getManifest(env, channel);
      const record: ReleaseRecord = {
        version,
        channel,
        appId: env.ALLOWED_APP_ID,
        bundleKey,
        sha256: actualSha,
        sizeBytes: bytes.byteLength,
        minNativeVersion,
        commitSha,
        releasedAt: new Date().toISOString(),
      };

      await env.OTA_BUCKET.put(`manifests/${channel}.json`, JSON.stringify(record, null, 2), {
        httpMetadata: {
          contentType: 'application/json',
          cacheControl: 'no-store',
        },
      });

      const history = await getHistory(env, channel);
      const nextHistory = [
        ...(previous ? [previous] : []),
        ...history.filter((h) => h.version !== version && h.version !== previous?.version),
      ].slice(0, 20);

      await env.OTA_BUCKET.put(`history/${channel}.json`, JSON.stringify(nextHistory, null, 2), {
        httpMetadata: {
          contentType: 'application/json',
          cacheControl: 'no-store',
        },
      });

      logEvent('info', 'bundle_published', {
        version,
        channel,
        sha256: actualSha,
        sizeBytes: bytes.byteLength,
      });

      return jsonResponse({ ok: true, release: record });
    }

    // Authenticated instant rollback endpoint
    if (path === '/admin/rollback' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      let body: { channel?: string; targetVersion?: string } = {};
      try {
        body = (await request.json()) as { channel?: string; targetVersion?: string };
      } catch {
        body = {};
      }

      const channel = sanitizeChannel(body.channel, env.DEFAULT_CHANNEL);
      const history = await getHistory(env, channel);
      if (history.length === 0) {
        return jsonResponse({ error: 'No previous release available to roll back to' }, 404);
      }

      const target = body.targetVersion
        ? history.find((h) => h.version === body.targetVersion)
        : history[0];
      if (!target) {
        return jsonResponse({ error: `Version ${body.targetVersion} not found in history` }, 404);
      }

      const current = await getManifest(env, channel);
      await env.OTA_BUCKET.put(`manifests/${channel}.json`, JSON.stringify(target, null, 2), {
        httpMetadata: {
          contentType: 'application/json',
          cacheControl: 'no-store',
        },
      });

      const nextHistory = [
        ...(current && current.version !== target.version ? [current] : []),
        ...history.filter((h) => h.version !== target.version && h.version !== current?.version),
      ].slice(0, 20);

      await env.OTA_BUCKET.put(`history/${channel}.json`, JSON.stringify(nextHistory, null, 2), {
        httpMetadata: {
          contentType: 'application/json',
          cacheControl: 'no-store',
        },
      });

      logEvent('warn', 'bundle_rolled_back', {
        channel,
        from: current?.version ?? 'unknown',
        to: target.version,
      });

      return jsonResponse({ ok: true, rolledBackTo: target });
    }

    // Authenticated release & history inspection endpoint
    if (path === '/admin/releases' && request.method === 'GET') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const channel = sanitizeChannel(
        url.searchParams.get('channel'),
        env.DEFAULT_CHANNEL,
      );
      const [current, history] = await Promise.all([
        getManifest(env, channel),
        getHistory(env, channel),
      ]);
      return jsonResponse({ channel, current, history });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
