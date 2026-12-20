interface PlazzaLogoProps {
  className?: string;
}

export function PlazzaLogo({ className = 'h-7 w-7' }: PlazzaLogoProps) {
  return (
    <img
      src="/images/plazza-icon.png"
      alt="PLAZZA Music"
      draggable={false}
      className={`${className} shrink-0 select-none object-contain drop-shadow-[0_0_8px_rgba(255,107,26,0.45)]`}
    />
  );
}
