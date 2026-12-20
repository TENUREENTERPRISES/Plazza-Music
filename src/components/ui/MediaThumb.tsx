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
    const thumbSrc = src.includes('#') ? src : `${src}#t=0.001`;
    return (
      <video
        src={thumbSrc}
        muted
        playsInline
        preload="metadata"
        style={style}
        className={`${className} [transform:translateZ(0)]`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={style}
      className={className}
    />
  );
}
