export type MusicPlatform =
  | 'spotify'
  | 'apple_music'
  | 'soundcloud'
  | 'youtube'
  | 'other';

export interface SongLink {
  platform: MusicPlatform;
  url: string;
}

export function normalizeSongUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (!parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function detectMusicPlatform(url: string): MusicPlatform {
  const lower = url.toLowerCase();
  if (lower.includes('spotify.com') || lower.includes('spotify.link')) {
    return 'spotify';
  }
  if (lower.includes('music.apple.com') || lower.includes('itunes.apple.com')) {
    return 'apple_music';
  }
  if (lower.includes('soundcloud.com') || lower.includes('on.soundcloud.com')) {
    return 'soundcloud';
  }
  if (
    lower.includes('music.youtube.com') ||
    lower.includes('youtube.com') ||
    lower.includes('youtu.be')
  ) {
    return 'youtube';
  }
  return 'other';
}

export function getPlatformLabel(platform: MusicPlatform): string {
  switch (platform) {
    case 'spotify':
      return 'Spotify';
    case 'apple_music':
      return 'Apple Music';
    case 'soundcloud':
      return 'SoundCloud';
    case 'youtube':
      return 'YouTube';
    default:
      return 'Listen';
  }
}
