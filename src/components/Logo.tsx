export function Logo({ name, light }: { name: string; light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden>
        <rect width="40" height="40" rx="10" fill="#0b6b63" />
        <path d="M11 30 20 9l9 21M15 23h10" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="31" cy="9" r="4" fill="#f2a20c" />
      </svg>
      <span className={`font-display text-base leading-tight font-extrabold tracking-tight sm:text-lg ${light ? "text-white" : "text-ink"}`}>{name}</span>
    </span>
  );
}
