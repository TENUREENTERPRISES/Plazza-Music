import type { CSSProperties } from 'react';

interface MediaThumbProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

export function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
}

export function MediaThumb({ src, alt, className = '', style }: MediaThumbProps) {
  if (isVideoUrl(src)) {
    return (
      <video
        src={src}
        muted
        playsInline
        preload="metadata"
        style={style}
        className={className}
      />
    );
  }

  return <img src={src} alt={alt} style={style} className={className} />;
}
