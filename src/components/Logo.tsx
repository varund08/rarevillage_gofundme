import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 group" aria-label="Rare Village Giving home">
      {/* Placeholder mark: three houses, a small village. Swap for the real Rare Village logo. */}
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <path d="M3 19 L9 13 L15 19 V27 H3 Z" fill="var(--color-coral)" />
        <path d="M11 16 L18 9 L25 16 V27 H11 Z" fill="var(--color-plum)" />
        <path d="M21 20 L25.5 15.5 L30 20 V27 H21 Z" fill="var(--color-sage)" />
      </svg>
      <span className="leading-none whitespace-nowrap">
        <span className="font-serif text-[1.3rem] text-ink">Rare Village</span>
        <span className="hidden sm:inline ml-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ink-faint">Giving</span>
      </span>
    </Link>
  );
}
