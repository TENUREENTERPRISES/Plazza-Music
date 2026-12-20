interface PlazzaLogoProps {
  className?: string;
}

export function PlazzaLogo({ className = 'h-7 w-7' }: PlazzaLogoProps) {
  return (
    <img
      src="/images/plazza-icon.jpg"
      alt="PLAZZA Music"
      draggable={false}
      className={`${className} shrink-0 select-none object-contain mix-blend-screen`}
    />
  );
}
