import { useId } from 'react';

interface PlazzaLogoProps {
  className?: string;
}

export function PlazzaLogo({ className = 'h-7 w-7' }: PlazzaLogoProps) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-[0_0_10px_rgba(255,107,26,0.65)]`}
      aria-label="PLAZZA Music"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="4"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFB366" />
          <stop offset="48%" stopColor="#FF7A1A" />
          <stop offset="100%" stopColor="#E54D00" />
        </linearGradient>
      </defs>
      {/* Stylized musical-note "P" mark */}
      <path
        d="M15.2 6.5C15.2 5.4 16.2 4.6 17.3 4.8L29.6 7.4C31.1 7.7 31.8 9.4 31 10.7C29.4 13.4 25.9 15.6 22 15.2L19.4 14.9V25.5C19.4 29.1 16.3 32 12.2 32C8.4 32 5.5 29.5 5.5 26.2C5.5 22.9 8.5 20.5 12.4 20.5C13.5 20.5 14.4 20.7 15.2 21V6.5ZM15.2 25.5C15.2 24.4 14 23.7 12.5 23.7C10.8 23.7 9.6 24.7 9.6 26C9.6 27.3 10.8 28.3 12.5 28.3C14.1 28.3 15.2 27.2 15.2 25.5ZM19.4 10.9L22.3 11.3C24.2 11.5 25.7 10.8 26.5 9.8L19.4 8.3V10.9Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}
