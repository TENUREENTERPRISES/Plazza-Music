import { supabase } from './supabase';

const MEDIA_BASE_URL = 'https://plazza-media.appfinder2026.workers.dev';

/**
 * Compresses avatar/banner images on-device before upload (max 1200px, JPEG 0.85)
 * so 2 MB PNGs shrink to ~100 KB without losing sharpness.
 */
async function compressImageIfPossible(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const fallbackExt = file.name.split('.').pop()?.toLowerCase() || 'jpeg';
  const fallbackType = file.type || 'image/jpeg';
  if (!fallbackType.startsWith('image/') || fallbackType === 'image/gif' || typeof document === 'undefined') {
    return { blob: file, contentType: fallbackType, ext: fallbackExt };
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || maxDim) * scale));
    const height = Math.max(1, Math.round((img.height || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, contentType: fallbackType, ext: fallbackExt };
    }
    ctx.drawImage(img, 0, 0, width, height);

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86),
    );
    if (!compressed || compressed.size >= file.size) {
      return { blob: file, contentType: fallbackType, ext: fallbackExt };
    }
    return { blob: compressed, contentType: 'image/jpeg', ext: 'jpeg' };
  } catch {
    return { blob: file, contentType: fallbackType, ext: fallbackExt };
  }
}

export async function uploadMediaToR2(
  userId: string,
  prefix: string,
  file: File,
): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const accessToken = session?.access_token;
  if (!accessToken) {
    throw new Error('Please sign in again before uploading.');
  }

  let body: Blob = file;
  let contentType = file.type || 'application/octet-stream';
  let ext = file.name.split('.').pop()?.toLowerCase() || (contentType.startsWith('video/') ? 'mp4' : 'jpeg');

  if (contentType.startsWith('image/')) {
    const compressed = await compressImageIfPossible(file);
    body = compressed.blob;
    contentType = compressed.contentType;
    ext = compressed.ext;
  }

  const cleanName = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const key = `${userId}/${cleanName}-${Date.now()}.${ext}`;

  const res = await fetch(`${MEDIA_BASE_URL}/upload/${key}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType,
    },
    body,
  });

  const payload = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !payload.url) {
    throw new Error(payload.error || `Upload failed (${res.status})`);
  }
  return payload.url;
}
