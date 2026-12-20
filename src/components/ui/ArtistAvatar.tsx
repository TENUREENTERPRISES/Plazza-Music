interface ArtistAvatarProps {
  src: string;
  alt: string;
  size?: number;
  ring?: boolean;
  onClick?: () => void;
}

export function ArtistAvatar({
  src,
  alt,
  size = 56,
  ring = true,
  onClick,
}: ArtistAvatarProps) {
  const wrapperClass = `relative shrink-0 rounded-full ${
    ring
      ? 'p-[2px] bg-gradient-to-tr from-[#E55208] via-[#FF7A1A] to-[#FFB366] shadow-[0_0_12px_rgba(255,107,26,0.35)]'
      : ''
  }`;

  const content = (
    <span
      className={wrapperClass}
      style={{ width: size, height: size, display: 'inline-flex' }}
    >
      <img
        src={src}
        alt={alt}
        className={`h-full w-full rounded-full object-cover object-top ${
          ring ? 'border-[2px] border-[#09090B]' : ''
        }`}
      />
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="rounded-full transition-transform active:scale-95"
        aria-label={`View ${alt} profile`}
      >
        {content}
      </button>
    );
  }

  return content;
}
