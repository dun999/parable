/** Parable's mark: a crescent moon with a needle and its thread looped through. */
export function Mark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M20.5 4.5a12 12 0 1 0 7 21.4A10 10 0 0 1 20.5 4.5Z" fill="#efe3c8" />
      <path d="M20.5 4.5a12 12 0 0 0-4.6 1A11 11 0 0 1 24 24.6a12 12 0 0 0 3.5 1.3A10 10 0 0 1 20.5 4.5Z" fill="#0a0a0f" opacity=".35" />
      <path d="M6 27 26.5 6.5" stroke="#c9ccd3" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="25.2" cy="7.8" rx="1.6" ry=".7" transform="rotate(-45 25.2 7.8)" fill="#0a0a0f" />
      <path d="M25.6 7.4c3 2 2.4 6.6-1.2 8.4-3.2 1.6-6.6-.6-8.6 1.6-1.6 1.8-.4 4.6 1.8 5" fill="none" stroke="#f97316" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
