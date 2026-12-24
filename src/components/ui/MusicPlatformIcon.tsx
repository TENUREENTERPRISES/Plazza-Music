import { ExternalLink } from 'lucide-react';
import type { MusicPlatform } from '../../lib/songLinks';

interface MusicPlatformIconProps {
  platform: MusicPlatform;
  className?: string;
}

export function MusicPlatformIcon({
  platform,
  className = 'h-3.5 w-3.5',
}: MusicPlatformIconProps) {
  if (platform === 'spotify') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={`${className} text-[#1DB954]`}
        aria-hidden="true"
      >
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 1 1-.33-1.46c4.57-1.04 8.5-.6 11.66 1.33.35.22.46.68.25 1.03Zm1.22-2.72a.94.94 0 0 1-1.29.31c-3.23-1.99-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.36-1.32 9.79-.68 13.5 1.6.44.27.58.85.31 1.29Zm.11-2.83C14.04 8.57 7.64 8.36 3.94 9.48a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.31-1.04 15.77 1.61a1.12 1.12 0 1 1-1.15 1.93Z" />
      </svg>
    );
  }

  if (platform === 'apple_music') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={`${className} text-[#FA243C]`}
        aria-hidden="true"
      >
        <path d="M17.5 3.2c-.12 0-.25.02-.38.05l-7.2 1.72A1.5 1.5 0 0 0 8.8 6.43v8.49a3.2 3.2 0 1 0 1.7 2.83V9.77l6.5-1.55v5.15a3.2 3.2 0 1 0 1.7 2.83V4.4a1.2 1.2 0 0 0-1.2-1.2Z" />
      </svg>
    );
  }

  if (platform === 'soundcloud') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={`${className} text-[#FF5500]`}
        aria-hidden="true"
      >
        <path d="M18.2 10.6c-.45 0-.88.09-1.27.25A4.9 4.9 0 0 0 12.1 7c-.35 0-.7.04-1.03.11v9.89h7.13a3.2 3.2 0 0 0 0-6.4ZM9.7 7.75c-.45.22-.85.51-1.2.86v8.39h1.2V7.75Zm-2.5 2.4c-.43.47-.78 1.03-1.02 1.65V17h1.02v-6.85Zm-2.3 2.55c-.55.56-.9 1.33-.9 2.18A2.12 2.12 0 0 0 6.12 17H4.9v-4.3Z" />
      </svg>
    );
  }

  if (platform === 'youtube') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={`${className} text-[#FF0000]`}
        aria-hidden="true"
      >
        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81ZM10 15.15V8.85L15.4 12 10 15.15Z" />
      </svg>
    );
  }

  return <ExternalLink className={`${className} text-[#FF8A38]`} />;
}
