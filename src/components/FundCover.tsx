import { cn } from "@/lib/utils";

// Soft, warm placeholders until a family uploads a photo.
const PALETTES = [
  ["#f6d9cc", "#e9a48d", "#d8664a"],
  ["#e4dbee", "#b7a1cc", "#5a3e73"],
  ["#dbe8dc", "#a9c5ad", "#5f8466"],
  ["#f6e8c9", "#e4c27f", "#b7862c"],
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function FundCover({
  imageId,
  name,
  className,
  rounded = true,
}: {
  imageId: string | null;
  name: string;
  className?: string;
  rounded?: boolean;
}) {
  if (imageId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/files/${imageId}`}
        alt={`Photo for ${name}`}
        className={cn("w-full object-cover bg-sand", rounded && "rounded-[var(--radius-card)]", className)}
      />
    );
  }
  const [bg, mid, fg] = PALETTES[hash(name) % PALETTES.length];
  const initial = name.trim()[0]?.toUpperCase() ?? "R";
  return (
    <div className={cn("relative w-full overflow-hidden", rounded && "rounded-[var(--radius-card)]", className)} style={{ background: bg }} aria-hidden>
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <circle cx="330" cy="40" r="120" fill={mid} opacity="0.45" />
        <circle cx="60" cy="250" r="110" fill={mid} opacity="0.35" />
        <path d="M0 210 C 90 170, 170 240, 260 200 S 400 190, 400 190 V260 H0 Z" fill={fg} opacity="0.18" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-serif text-[5rem] italic" style={{ color: fg, opacity: 0.55 }}>
        {initial}
      </span>
    </div>
  );
}
