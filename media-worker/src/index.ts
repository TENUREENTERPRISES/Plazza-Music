interface Env {
  MEDIA_BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
}

const MAX_UPLOAD_BYTES = 60 * 1024 * 1024; // 60 MB

function corsHeaders(origin?: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Range',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, ETag',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data: unknown, status = 200, origin?: string | null): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(origin),
    },
  });
}

function parseRange(rangeHeader: string | null, totalSize: number): { offset: number; length: number; end: number } | null {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=')) return null;
  const spec = rangeHeader.slice(6).split(',')[0]?.trim();
  if (!spec) return null;
  const [startStr, endStr] = spec.split('-');
  if (startStr === '' && endStr) {
    const suffix = parseInt(endStr, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    const length = Math.min(suffix, totalSize);
    const offset = Math.max(0, totalSize - length);
    return { offset, length, end: totalSize - 1 };
  }
  const offset = parseInt(startStr, 10);
  if (!Number.isFinite(offset) || offset < 0 || offset >= totalSize) return null;
  const end = endStr ? Math.min(totalSize - 1, parseInt(endStr, 10)) : totalSize - 1;
  if (!Number.isFinite(end) || end < offset) return null;
  return { offset, length: end - offset + 1, end };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    // Authenticated upload: PUT /upload/<userId>/<filename>
    if (url.pathname.startsWith('/upload/') && request.method === 'PUT') {
      const authHeader = request.headers.get('Authorization') || '';
      if (!authHeader.startsWith('Bearer ')) {
        return json({ error: 'Missing Authorization token' }, 401, origin);
      }

      const key = decodeURIComponent(url.pathname.slice('/upload/'.length)).replace(/^\/+/, '');
      if (!key || key.includes('..')) {
        return json({ error: 'Invalid object key' }, 400, origin);
      }

      // Verify Supabase JWT
      const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: env.SUPABASE_PUBLISHABLE_KEY,
          Authorization: authHeader,
        },
      });
      if (!userRes.ok) {
        return json({ error: 'Invalid or expired session' }, 401, origin);
      }
      const user = (await userRes.json()) as { id?: string };
      if (!user.id || !key.startsWith(`${user.id}/`)) {
        return json({ error: 'Forbidden: key must be inside your user folder' }, 403, origin);
      }

      const contentLength = parseInt(request.headers.get('Content-Length') || '0', 10);
      if (contentLength > MAX_UPLOAD_BYTES) {
        return json({ error: 'File exceeds 60 MB upload limit' }, 413, origin);
      }

      const contentType = request.headers.get('Content-Type') || 'application/octet-stream';
      if (!contentType.startsWith('video/') && !contentType.startsWith('image/')) {
        return json({ error: 'Only video and image uploads are supported' }, 415, origin);
      }

      const body = await request.arrayBuffer();
      if (body.byteLength === 0 || body.byteLength > MAX_UPLOAD_BYTES) {
        return json({ error: 'Invalid file size' }, 400, origin);
      }

      await env.MEDIA_BUCKET.put(key, body, {
        httpMetadata: {
          contentType,
          cacheControl: 'public, max-age=31536000, immutable',
        },
      });

      const publicUrl = `${url.origin}/${key}`;
      return json({ ok: true, key, url: publicUrl }, 200, origin);
    }

    // Public GET / HEAD streaming with HTTP 206 Range support
    if (request.method === 'GET' || request.method === 'HEAD') {
      const key = decodeURIComponent(url.pathname.slice(1));
      if (!key) {
        return json({ service: 'plazza-media', status: 'ok' }, 200, origin);
      }

      const head = await env.MEDIA_BUCKET.head(key);
      if (!head) {
        return new Response('Not found', { status: 404, headers: corsHeaders(origin) });
      }

      const contentType = head.httpMetadata?.contentType || 'application/octet-stream';
      const range = parseRange(request.headers.get('Range'), head.size);

      const headers = new Headers(corsHeaders(origin));
      headers.set('Content-Type', contentType);
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('ETag', head.httpEtag);

      if (request.method === 'HEAD') {
        headers.set('Content-Length', String(head.size));
        return new Response(null, { status: 200, headers });
      }

      if (range) {
        const obj = await env.MEDIA_BUCKET.get(key, {
          range: { offset: range.offset, length: range.length },
        });
        if (!obj || !obj.body) {
          return new Response('Not found', { status: 404, headers: corsHeaders(origin) });
        }
        headers.set('Content-Range', `bytes ${range.offset}-${range.end}/${head.size}`);
        headers.set('Content-Length', String(range.length));
        return new Response(obj.body, { status: 206, headers });
      }

      const obj = await env.MEDIA_BUCKET.get(key);
      if (!obj || !obj.body) {
        return new Response('Not found', { status: 404, headers: corsHeaders(origin) });
      }
      headers.set('Content-Length', String(head.size));
      return new Response(obj.body, { status: 200, headers });
    }

    return new Response('Method not allowed', { status: 405, headers: corsHeaders(origin) });
  },
};
