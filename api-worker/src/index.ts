import bcrypt from 'bcryptjs';

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
}

interface AuthUser {
  id: string;
  email: string;
  isAdmin: boolean;
}

const BOOL_COLS = new Set([
  'verified',
  'is_banned',
  'is_trending',
  'show_in_studio',
  'show_in_profile_grid',
  'is_hero',
  'default_reminder',
  'is_community',
  'is_featured',
  'is_read',
  'is_admin',
]);

const JSON_COLS = new Set(['tags', 'song_links']);

const ALLOWED_TABLES: Record<string, { pk: string; conflict?: string[]; cols: Set<string> }> = {
  artists: {
    pk: 'id',
    cols: new Set([
      'id', 'slug', 'display_name', 'full_name', 'handle', 'verified', 'is_banned',
      'banned_at', 'ban_reason', 'genre', 'avatar_url', 'banner_url', 'followers_label',
      'followers_count', 'following_count', 'releases_count', 'bio_line_1', 'bio_line_2',
      'link_label', 'is_trending', 'sort_order', 'created_at',
    ]),
  },
  posts: {
    pk: 'id',
    cols: new Set([
      'id', 'artist_id', 'owner_user_id', 'feed_scope', 'title', 'subtitle',
      'caption_line_1', 'caption_line_2', 'media_url', 'mobile_media_url', 'track_title',
      'duration', 'status', 'meta_text', 'likes_label', 'comments_label', 'bookmarks_label',
      'shares_label', 'views_label', 'likes_count', 'comments_count', 'bookmarks_count',
      'shares_count', 'views_count', 'object_position', 'tags', 'song_links',
      'show_in_studio', 'show_in_profile_grid', 'sort_order', 'created_at',
    ]),
  },
  releases: {
    pk: 'id',
    cols: new Set([
      'id', 'artist_id', 'title', 'subtitle', 'release_type', 'year_label',
      'plays_label', 'cover_url', 'is_featured', 'sort_order', 'created_at',
    ]),
  },
  live_events: {
    pk: 'id',
    cols: new Set([
      'id', 'artist_id', 'title', 'subtitle', 'status', 'date_time_label',
      'thumbnail_url', 'viewers_label', 'is_hero', 'default_reminder', 'sort_order', 'created_at',
    ]),
  },
  playlists: {
    pk: 'id',
    cols: new Set([
      'id', 'title', 'curator', 'description', 'mood', 'track_count', 'saves_label',
      'cover_url', 'is_community', 'is_featured', 'sort_order', 'owner_user_id', 'created_at',
    ]),
  },
  playlist_items: {
    pk: 'id',
    conflict: ['playlist_id', 'post_id'],
    cols: new Set(['id', 'playlist_id', 'post_id', 'position', 'created_at']),
  },
  user_interactions: {
    pk: 'id',
    conflict: ['user_id', 'entity_type', 'entity_id', 'interaction_type'],
    cols: new Set(['id', 'user_id', 'entity_type', 'entity_id', 'interaction_type', 'created_at']),
  },
  comments: {
    pk: 'id',
    cols: new Set(['id', 'post_id', 'user_id', 'artist_id', 'body', 'created_at']),
  },
  notifications: {
    pk: 'id',
    cols: new Set([
      'id', 'recipient_user_id', 'actor_user_id', 'type', 'entity_id', 'message',
      'is_read', 'created_at',
    ]),
  },
  content_reports: {
    pk: 'id',
    cols: new Set(['id', 'post_id', 'reporter_user_id', 'reason', 'details', 'created_at']),
  },
};

function corsHeaders(origin?: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'apikey, Authorization, Content-Type, Prefer, Range, X-Client-Info, x-supabase-api-version',
    'Access-Control-Expose-Headers': 'Content-Range',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data: unknown, status = 200, origin?: string | null, extra?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(origin),
      ...extra,
    },
  });
}

function b64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64UrlDecode(str: string): Uint8Array {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = b64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const key = await getHmacKey(secret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
  return `${data}.${b64UrlEncode(sig)}`;
}

async function verifyJwt(token: string, secret: string): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const key = await getHmacKey(secret);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      b64UrlDecode(sig),
      new TextEncoder().encode(`${header}.${body}`),
    );
    if (!ok) return null;
    const parsed = JSON.parse(new TextDecoder().decode(b64UrlDecode(body))) as Record<string, unknown>;
    if (typeof parsed.exp === 'number' && Math.floor(Date.now() / 1000) > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function getAuthUser(request: Request, env: Env): Promise<AuthUser | null> {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const claims = await verifyJwt(token, env.JWT_SECRET);
  if (!claims || typeof claims.sub !== 'string' || typeof claims.email !== 'string') {
    return null;
  }
  const row = await env.DB.prepare(
    'SELECT id, email, is_admin, banned_until FROM users WHERE id = ?',
  )
    .bind(claims.sub)
    .first<{ id: string; email: string; is_admin: number; banned_until: string | null }>();
  if (!row) return null;
  if (row.banned_until && new Date(row.banned_until).getTime() > Date.now()) {
    return null;
  }
  return { id: row.id, email: row.email, isAdmin: row.is_admin === 1 };
}

async function issueSessionResponse(
  user: { id: string; email: string; created_at: string; is_admin: number },
  env: Env,
) {
  const nowSec = Math.floor(Date.now() / 1000);
  const accessExp = nowSec + 60 * 60 * 24 * 7; // 7 days
  const refreshExp = nowSec + 60 * 60 * 24 * 30; // 30 days
  const accessToken = await signJwt(
    {
      sub: user.id,
      email: user.email,
      role: 'authenticated',
      aud: 'authenticated',
      iat: nowSec,
      exp: accessExp,
    },
    env.JWT_SECRET,
  );
  const refreshToken = await signJwt(
    {
      sub: user.id,
      email: user.email,
      type: 'refresh',
      iat: nowSec,
      exp: refreshExp,
    },
    env.JWT_SECRET,
  );

  const userObj = {
    id: user.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: user.email,
    email_confirmed_at: user.created_at,
    created_at: user.created_at,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
  };

  return {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: 60 * 60 * 24 * 7,
    expires_at: accessExp,
    refresh_token: refreshToken,
    user: userObj,
  };
}

function deserializeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (BOOL_COLS.has(k)) {
      out[k] = v === 1 || v === true || v === '1' || v === 'true';
    } else if (JSON_COLS.has(k)) {
      if (typeof v === 'string') {
        try {
          out[k] = JSON.parse(v);
        } catch {
          out[k] = [];
        }
      } else {
        out[k] = Array.isArray(v) ? v : [];
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}

function serializeValue(col: string, val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null) return null;
  if (BOOL_COLS.has(col)) return val === true || val === 1 || val === 'true' ? 1 : 0;
  if (JSON_COLS.has(col)) return typeof val === 'string' ? val : JSON.stringify(val);
  return val;
}

function formatCompact(n: number): string {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(v);
}

function parseFilterConditions(
  params: URLSearchParams,
  allowedCols: Set<string>,
): { whereSql: string; bindings: unknown[] } {
  const clauses: string[] = [];
  const bindings: unknown[] = [];

  for (const [key, val] of params.entries()) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(key)) continue;

    if (key === 'or' && val.startsWith('(') && val.endsWith(')')) {
      const inner = val.slice(1, -1);
      const parts = inner.split(',');
      const orClauses: string[] = [];
      for (const part of parts) {
        const idx = part.indexOf('.');
        if (idx === -1) continue;
        const col = part.slice(0, idx);
        const rest = part.slice(idx + 1);
        if (!allowedCols.has(col)) continue;
        if (rest.startsWith('ilike.')) {
          const pattern = rest.slice(6).replace(/\*/g, '%');
          orClauses.push(`LOWER(${col}) LIKE LOWER(?)`);
          bindings.push(pattern);
        } else if (rest.startsWith('eq.')) {
          orClauses.push(`${col} = ?`);
          bindings.push(serializeValue(col, rest.slice(3)));
        }
      }
      if (orClauses.length > 0) {
        clauses.push(`(${orClauses.join(' OR ')})`);
      }
      continue;
    }

    if (!allowedCols.has(key)) continue;
    if (val.startsWith('eq.')) {
      clauses.push(`${key} = ?`);
      bindings.push(serializeValue(key, val.slice(3)));
    } else if (val.startsWith('neq.')) {
      clauses.push(`${key} != ?`);
      bindings.push(serializeValue(key, val.slice(4)));
    } else if (val.startsWith('ilike.')) {
      clauses.push(`LOWER(${key}) LIKE LOWER(?)`);
      bindings.push(val.slice(6).replace(/\*/g, '%'));
    } else if (val.startsWith('in.(') && val.endsWith(')')) {
      const items = val.slice(4, -1).split(',').filter(Boolean);
      if (items.length > 0) {
        clauses.push(`${key} IN (${items.map(() => '?').join(',')})`);
        bindings.push(...items.map((it) => serializeValue(key, it)));
      }
    }
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    bindings,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === '/' || url.pathname === '/health') {
      return json({ service: 'plazza-api', backend: 'cloudflare-d1', status: 'ok' }, 200, origin);
    }

    // ==================== AUTH ENDPOINTS ====================
    if (url.pathname === '/auth/v1/signup' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        password?: string;
      };
      const email = (body.email ?? '').trim().toLowerCase();
      const password = body.password ?? '';
      if (!email || !password || password.length < 6) {
        return json({ message: 'Valid email and password (6+ chars) required' }, 400, origin);
      }

      const existing = await env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?')
        .bind(email)
        .first<{ id: string }>();
      if (existing) {
        return json({ message: 'User already registered', msg: 'User already registered' }, 400, origin);
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const hash = bcrypt.hashSync(password, 10);

      await env.DB.prepare(
        'INSERT INTO users (id, email, password_hash, created_at, last_sign_in_at, is_admin) VALUES (?, ?, ?, ?, ?, 0)',
      )
        .bind(id, email, hash, now, now)
        .run();

      const session = await issueSessionResponse({ id, email, created_at: now, is_admin: 0 }, env);
      return json(session, 200, origin);
    }

    if (url.pathname === '/auth/v1/token' && request.method === 'POST') {
      const grantType = url.searchParams.get('grant_type') || 'password';
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        password?: string;
        refresh_token?: string;
      };

      if (grantType === 'refresh_token') {
        const rt = body.refresh_token || '';
        const claims = await verifyJwt(rt, env.JWT_SECRET);
        if (!claims || claims.type !== 'refresh' || typeof claims.sub !== 'string') {
          return json({ error: 'invalid_grant', error_description: 'Invalid refresh token' }, 400, origin);
        }
        const user = await env.DB.prepare(
          'SELECT id, email, created_at, is_admin, banned_until FROM users WHERE id = ?',
        )
          .bind(claims.sub)
          .first<{ id: string; email: string; created_at: string; is_admin: number; banned_until: string | null }>();
        if (!user || (user.banned_until && new Date(user.banned_until).getTime() > Date.now())) {
          return json({ error: 'invalid_grant', error_description: 'Account unavailable' }, 400, origin);
        }
        return json(await issueSessionResponse(user, env), 200, origin);
      }

      const email = (body.email ?? '').trim().toLowerCase();
      const password = body.password ?? '';
      const user = await env.DB.prepare(
        'SELECT id, email, password_hash, created_at, is_admin, banned_until FROM users WHERE LOWER(email) = ?',
      )
        .bind(email)
        .first<{
          id: string;
          email: string;
          password_hash: string;
          created_at: string;
          is_admin: number;
          banned_until: string | null;
        }>();

      if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        return json(
          { error: 'invalid_grant', error_description: 'Invalid login credentials' },
          400,
          origin,
        );
      }
      if (user.banned_until && new Date(user.banned_until).getTime() > Date.now()) {
        return json(
          { error: 'user_banned', error_description: 'This account has been suspended.' },
          403,
          origin,
        );
      }

      await env.DB.prepare('UPDATE users SET last_sign_in_at = ? WHERE id = ?')
        .bind(new Date().toISOString(), user.id)
        .run();

      return json(await issueSessionResponse(user, env), 200, origin);
    }

    if (url.pathname === '/auth/v1/user') {
      const authUser = await getAuthUser(request, env);
      if (!authUser) {
        return json({ message: 'Invalid or expired token' }, 401, origin);
      }
      if (request.method === 'GET') {
        const u = await env.DB.prepare('SELECT id, email, created_at FROM users WHERE id = ?')
          .bind(authUser.id)
          .first<{ id: string; email: string; created_at: string }>();
        return json(
          {
            id: authUser.id,
            aud: 'authenticated',
            role: 'authenticated',
            email: authUser.email,
            email_confirmed_at: u?.created_at,
            created_at: u?.created_at,
          },
          200,
          origin,
        );
      }
      if (request.method === 'PUT') {
        const body = (await request.json().catch(() => ({}))) as { password?: string };
        const pw = (body.password ?? '').trim();
        if (pw.length < 6) {
          return json({ message: 'Password must be at least 6 characters' }, 400, origin);
        }
        const hash = bcrypt.hashSync(pw, 10);
        await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
          .bind(hash, authUser.id)
          .run();
        return json({ id: authUser.id, email: authUser.email }, 200, origin);
      }
    }

    if (url.pathname === '/auth/v1/logout' && request.method === 'POST') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    // ==================== RPC ENDPOINTS ====================
    if (url.pathname.startsWith('/rest/v1/rpc/') && request.method === 'POST') {
      const fn = url.pathname.slice('/rest/v1/rpc/'.length);
      const args = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const authUser = await getAuthUser(request, env);

      if (fn === 'increment_post_view') {
        const postId = String(args.p_post_id || '');
        if (postId) {
          const row = await env.DB.prepare('SELECT views_count FROM posts WHERE id = ?')
            .bind(postId)
            .first<{ views_count: number }>();
          const next = (row?.views_count ?? 0) + 1;
          await env.DB.prepare('UPDATE posts SET views_count = ?, views_label = ? WHERE id = ?')
            .bind(next, formatCompact(next), postId)
            .run();
        }
        return json(null, 200, origin);
      }

      if (fn === 'delete_my_account') {
        if (!authUser) return json({ message: 'Unauthorized' }, 401, origin);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM user_interactions WHERE user_id = ?').bind(authUser.id),
          env.DB.prepare('DELETE FROM comments WHERE user_id = ?').bind(authUser.id),
          env.DB.prepare('DELETE FROM notifications WHERE recipient_user_id = ? OR actor_user_id = ?').bind(authUser.id, authUser.id),
          env.DB.prepare('DELETE FROM posts WHERE artist_id = ? OR owner_user_id = ?').bind(authUser.id, authUser.id),
          env.DB.prepare('DELETE FROM live_events WHERE artist_id = ?').bind(authUser.id),
          env.DB.prepare('DELETE FROM playlists WHERE owner_user_id = ?').bind(authUser.id),
          env.DB.prepare('DELETE FROM artists WHERE id = ?').bind(authUser.id),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(authUser.id),
        ]);
        return json(null, 200, origin);
      }

      if (fn === 'is_plazza_admin') {
        return json(Boolean(authUser?.isAdmin), 200, origin);
      }

      // Admin-only RPCs
      if (!authUser?.isAdmin) {
        return json({ message: 'Forbidden: admin access required' }, 403, origin);
      }

      if (fn === 'admin_get_dashboard') {
        const [
          statsRow,
          artistsRes,
          postsRes,
          reportsRes,
          liveRes,
        ] = await Promise.all([
          env.DB.prepare(`
            SELECT
              (SELECT count(*) FROM artists) AS total_artists,
              (SELECT count(*) FROM artists WHERE verified = 1) AS verified_artists,
              (SELECT count(*) FROM artists WHERE is_banned = 1) AS banned_artists,
              (SELECT count(*) FROM posts) AS total_posts,
              (SELECT count(*) FROM posts WHERE status = 'published') AS published_posts,
              (SELECT COALESCE(sum(views_count), 0) FROM posts) AS total_views,
              (SELECT COALESCE(sum(likes_count), 0) FROM posts) AS total_likes,
              (SELECT count(*) FROM content_reports) AS open_reports,
              (SELECT count(*) FROM live_events WHERE status = 'live') AS live_now,
              (SELECT count(*) FROM playlists) AS total_playlists
          `).first(),
          env.DB.prepare(`
            SELECT a.*, u.email, u.last_sign_in_at,
              (SELECT count(*) FROM posts p WHERE p.artist_id = a.id) AS post_count,
              (SELECT COALESCE(sum(p.views_count), 0) FROM posts p WHERE p.artist_id = a.id) AS total_views,
              (SELECT COALESCE(sum(p.likes_count), 0) FROM posts p WHERE p.artist_id = a.id) AS total_likes
            FROM artists a
            LEFT JOIN users u ON u.id = a.id
            ORDER BY a.created_at DESC
          `).all(),
          env.DB.prepare(`
            SELECT p.*, a.full_name AS artist_name, a.handle AS artist_handle, a.avatar_url AS artist_avatar_url
            FROM posts p
            LEFT JOIN artists a ON a.id = p.artist_id
            ORDER BY p.created_at DESC
          `).all(),
          env.DB.prepare(`
            SELECT r.*, p.title AS post_title, p.track_title AS post_track_title,
              p.media_url AS post_media_url, p.artist_id AS post_artist_id,
              pa.full_name AS post_artist_name, ru.email AS reporter_email
            FROM content_reports r
            LEFT JOIN posts p ON p.id = r.post_id
            LEFT JOIN artists pa ON pa.id = p.artist_id
            LEFT JOIN users ru ON ru.id = r.reporter_user_id
            ORDER BY r.created_at DESC
          `).all(),
          env.DB.prepare(`
            SELECT l.*, a.full_name AS artist_name, a.handle AS artist_handle
            FROM live_events l
            LEFT JOIN artists a ON a.id = l.artist_id
            ORDER BY l.created_at DESC
          `).all(),
        ]);

        return json(
          {
            stats: statsRow,
            artists: artistsRes.results.map((r) => deserializeRow(r as Record<string, unknown>)),
            posts: postsRes.results.map((r) => deserializeRow(r as Record<string, unknown>)),
            reports: reportsRes.results.map((r) => deserializeRow(r as Record<string, unknown>)),
            live_events: liveRes.results.map((r) => deserializeRow(r as Record<string, unknown>)),
          },
          200,
          origin,
        );
      }

      if (fn === 'admin_toggle_verified') {
        await env.DB.prepare('UPDATE artists SET verified = ? WHERE id = ?')
          .bind(args.is_verified ? 1 : 0, String(args.target_artist_id || ''))
          .run();
        return json(null, 200, origin);
      }

      if (fn === 'admin_ban_artist') {
        const id = String(args.target_artist_id || '');
        const ban = Boolean(args.should_ban);
        const reason = String(args.reason || 'Banned by PLAZZA Admin').trim();
        await env.DB.batch([
          env.DB.prepare(
            'UPDATE artists SET is_banned = ?, banned_at = ?, ban_reason = ? WHERE id = ?',
          ).bind(ban ? 1 : 0, ban ? new Date().toISOString() : null, ban ? reason : null, id),
          env.DB.prepare('UPDATE users SET banned_until = ? WHERE id = ?').bind(
            ban ? '2099-12-31T23:59:59Z' : null,
            id,
          ),
        ]);
        return json(null, 200, origin);
      }

      if (fn === 'admin_update_post_status') {
        const status = String(args.new_status || 'published');
        if (!['published', 'draft', 'archived'].includes(status)) {
          return json({ message: 'Invalid status' }, 400, origin);
        }
        await env.DB.prepare('UPDATE posts SET status = ? WHERE id = ?')
          .bind(status, String(args.target_post_id || ''))
          .run();
        return json(null, 200, origin);
      }

      if (fn === 'admin_update_post_metrics') {
        const likes = Math.max(0, Number(args.new_likes) || 0);
        const views = Math.max(0, Number(args.new_views) || 0);
        await env.DB.prepare(
          'UPDATE posts SET likes_count = ?, likes_label = ?, views_count = ?, views_label = ? WHERE id = ?',
        )
          .bind(likes, formatCompact(likes), views, formatCompact(views), String(args.target_post_id || ''))
          .run();
        return json(null, 200, origin);
      }

      if (fn === 'admin_update_artist_followers') {
        const followers = Math.max(0, Number(args.new_followers) || 0);
        await env.DB.prepare('UPDATE artists SET followers_count = ?, followers_label = ? WHERE id = ?')
          .bind(followers, formatCompact(followers), String(args.target_artist_id || ''))
          .run();
        return json(null, 200, origin);
      }

      if (fn === 'admin_delete_post') {
        const id = String(args.target_post_id || '');
        await env.DB.batch([
          env.DB.prepare('DELETE FROM content_reports WHERE post_id = ?').bind(id),
          env.DB.prepare('DELETE FROM comments WHERE post_id = ?').bind(id),
          env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id),
        ]);
        return json(null, 200, origin);
      }

      if (fn === 'admin_dismiss_report') {
        await env.DB.prepare('DELETE FROM content_reports WHERE id = ?')
          .bind(String(args.target_report_id || ''))
          .run();
        return json(null, 200, origin);
      }

      if (fn === 'admin_end_live_event') {
        await env.DB.prepare("UPDATE live_events SET status = 'past' WHERE id = ?")
          .bind(String(args.target_event_id || ''))
          .run();
        return json(null, 200, origin);
      }

      if (fn === 'admin_delete_artist_account') {
        const id = String(args.target_artist_id || '');
        if (id === authUser.id) {
          return json({ message: 'Cannot delete your own active admin account' }, 400, origin);
        }
        await env.DB.batch([
          env.DB.prepare('DELETE FROM posts WHERE artist_id = ?').bind(id),
          env.DB.prepare('DELETE FROM live_events WHERE artist_id = ?').bind(id),
          env.DB.prepare('DELETE FROM artists WHERE id = ?').bind(id),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id),
        ]);
        return json(null, 200, origin);
      }

      return json({ message: `Unknown RPC: ${fn}` }, 404, origin);
    }

    // ==================== REST TABLE ENDPOINTS ====================
    if (url.pathname.startsWith('/rest/v1/')) {
      const table = url.pathname.slice('/rest/v1/'.length);
      const spec = ALLOWED_TABLES[table];
      if (!spec) {
        return json({ message: `Unknown table: ${table}` }, 404, origin);
      }

      const authUser = await getAuthUser(request, env);
      const prefer = request.headers.get('Prefer') || '';

      if (request.method === 'GET' || request.method === 'HEAD') {
        const { whereSql, bindings } = parseFilterConditions(url.searchParams, spec.cols);
        const orderParam = url.searchParams.get('order');
        let orderSql = '';
        if (orderParam) {
          const orderParts: string[] = [];
          for (const item of orderParam.split(',')) {
            const [col, dir] = item.split('.');
            if (spec.cols.has(col)) {
              orderParts.push(`${col} ${dir === 'desc' ? 'DESC' : 'ASC'}`);
            }
          }
          if (orderParts.length > 0) orderSql = `ORDER BY ${orderParts.join(', ')}`;
        }

        let limitSql = '';
        const limitParam = url.searchParams.get('limit');
        const offsetParam = url.searchParams.get('offset');
        if (limitParam && /^\d+$/.test(limitParam)) {
          limitSql = `LIMIT ${limitParam}`;
          if (offsetParam && /^\d+$/.test(offsetParam)) {
            limitSql += ` OFFSET ${offsetParam}`;
          }
        }

        const res = await env.DB.prepare(`SELECT * FROM ${table} ${whereSql} ${orderSql} ${limitSql}`)
          .bind(...bindings)
          .all();
        const rows = res.results.map((r) => deserializeRow(r as Record<string, unknown>));

        const accept = request.headers.get('Accept') || '';
        if (accept.includes('application/vnd.pgrst.object+json')) {
          return json(rows[0] ?? null, rows[0] ? 200 : 406, origin);
        }
        return json(rows, 200, origin);
      }

      // All mutations require authentication
      if (!authUser) {
        return json({ message: 'Authentication required' }, 401, origin);
      }

      if (request.method === 'POST') {
        const rawBody = await request.json().catch(() => ({}));
        const items = (Array.isArray(rawBody) ? rawBody : [rawBody]) as Record<string, unknown>[];
        const isUpsert = prefer.includes('resolution=merge-duplicates');
        const insertedRows: Record<string, unknown>[] = [];

        for (const item of items) {
          const row: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(item)) {
            if (spec.cols.has(k)) row[k] = serializeValue(k, v);
          }
          if (!row[spec.pk]) row[spec.pk] = crypto.randomUUID();
          if (spec.cols.has('created_at') && !row.created_at) {
            row.created_at = new Date().toISOString();
          }

          // Enforce user ownership on user-scoped tables
          if (table === 'posts' && !row.owner_user_id) row.owner_user_id = authUser.id;
          if (table === 'user_interactions') row.user_id = authUser.id;
          if (table === 'comments') row.user_id = authUser.id;
          if (table === 'content_reports') row.reporter_user_id = authUser.id;
          if (table === 'playlists' && !row.owner_user_id) row.owner_user_id = authUser.id;

          const cols = Object.keys(row);
          const vals = cols.map((c) => row[c]);
          const placeholders = cols.map(() => '?').join(', ');

          if (isUpsert) {
            const onConflictParam = url.searchParams.get('on_conflict');
            const conflictCols = onConflictParam
              ? onConflictParam.split(',').filter((c) => spec.cols.has(c))
              : spec.conflict ?? [spec.pk];
            const updateCols = cols.filter((c) => !conflictCols.includes(c) && c !== spec.pk);
            const updateSql =
              updateCols.length > 0
                ? `DO UPDATE SET ${updateCols.map((c) => `${c} = excluded.${c}`).join(', ')}`
                : 'DO NOTHING';
            await env.DB.prepare(
              `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT(${conflictCols.join(', ')}) ${updateSql}`,
            )
              .bind(...vals)
              .run();
          } else {
            await env.DB.prepare(
              `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`,
            )
              .bind(...vals)
              .run();
          }
          insertedRows.push(deserializeRow(row));
        }

        if (prefer.includes('return=representation')) {
          return json(Array.isArray(rawBody) ? insertedRows : insertedRows[0], 201, origin);
        }
        return new Response(null, { status: 201, headers: corsHeaders(origin) });
      }

      if (request.method === 'PATCH') {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const { whereSql, bindings } = parseFilterConditions(url.searchParams, spec.cols);
        if (!whereSql) {
          return json({ message: 'Filter required for PATCH' }, 400, origin);
        }
        const setCols: string[] = [];
        const setVals: unknown[] = [];
        for (const [k, v] of Object.entries(body)) {
          if (spec.cols.has(k) && k !== spec.pk) {
            setCols.push(`${k} = ?`);
            setVals.push(serializeValue(k, v));
          }
        }
        if (setCols.length === 0) {
          return json({ message: 'No valid columns to update' }, 400, origin);
        }

        await env.DB.prepare(`UPDATE ${table} SET ${setCols.join(', ')} ${whereSql}`)
          .bind(...setVals, ...bindings)
          .run();

        if (prefer.includes('return=representation')) {
          const updated = await env.DB.prepare(`SELECT * FROM ${table} ${whereSql}`)
            .bind(...bindings)
            .all();
          return json(
            updated.results.map((r) => deserializeRow(r as Record<string, unknown>)),
            200,
            origin,
          );
        }
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }

      if (request.method === 'DELETE') {
        const { whereSql, bindings } = parseFilterConditions(url.searchParams, spec.cols);
        if (!whereSql) {
          return json({ message: 'Filter required for DELETE' }, 400, origin);
        }
        await env.DB.prepare(`DELETE FROM ${table} ${whereSql}`)
          .bind(...bindings)
          .run();
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }
    }

    return json({ message: 'Not found' }, 404, origin);
  },
};
