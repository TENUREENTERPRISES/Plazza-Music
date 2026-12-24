interface VerifiedBadgeProps {
  className?: string;
  variant?: 'light' | 'orange' | 'red';
}

export function VerifiedBadge({
  className = 'h-[15px] w-[15px]',
  variant = 'light',
}: VerifiedBadgeProps) {
  const fill =
    variant === 'red' ? '#EF4444' : variant === 'orange' ? '#FF7A1A' : '#F8F8FA';
  const stroke = variant === 'light' ? '#09090B' : '#FFFFFF';
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0`}
      aria-label="Verified artist"
    >
      <circle cx="10" cy="10" r="8.5" fill={fill} />
      <path
        d="M6.4 10.2L8.8 12.6L13.8 7.5"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
