import { cn } from "@/lib/utils";

// Until a family uploads a photo, show a quiet landscape: rolling hills with a
// small village on them, echoing the Rare Village mark. Colors vary by name so
// a page of placeholders doesn't look like one repeated tile.
const PALETTES = [
  { sky: "#fbeee6", sun: "#f3c9b6", far: "#ecd3c5", near: "#e2b9a6", house: "#d8664a" },
  { sky: "#f1ecf6", sun: "#dccdea", far: "#ddd2e8", near: "#c9b8dc", house: "#5a3e73" },
  { sky: "#edf3ec", sun: "#cfe0cf", far: "#d5e4d4", near: "#b9d0bb", house: "#5f8466" },
  { sky: "#fbf3e2", sun: "#f1dcab", far: "#efe0bd", near: "#e3cc98", house: "#b7862c" },
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

function House({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return <path d={`M${x} ${y} l${6 * s} ${-6 * s} l${6 * s} ${6 * s} v${8 * s} h${-12 * s} z`} fill={color} />;
}

export function FundCover({
  imageId,
  name,
  className,
  rounded = true,
  isLogo = false,
}: {
  imageId: string | null;
  isLogo?: boolean;
  name: string;
  className?: string;
  rounded?: boolean;
}) {
  const radius = rounded && "rounded-[var(--radius-card)]";
  if (imageId && isLogo) {
    // Most funds have a logo, not a photo: show it whole, centered on white.
    return (
      <div className={cn("flex items-center justify-center bg-white border border-line p-5 md:p-8", radius, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/files/${imageId}`} alt={`${name} logo`} className="max-h-full max-w-full object-contain" />
      </div>
    );
  }
  if (imageId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/files/${imageId}`} alt={`Photo for ${name}`} className={cn("w-full object-cover bg-sand", radius, className)} />
    );
  }
  const h = hash(name);
  const p = PALETTES[h % PALETTES.length];
  const shift = (h >> 3) % 120; // move the village along the hill
  const sunX = 70 + ((h >> 7) % 260);
  return (
    <div className={cn("relative w-full overflow-hidden", radius, className)} style={{ background: p.sky }} aria-hidden>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <circle cx={sunX} cy="78" r="34" fill={p.sun} />
        <path d="M0 170 C 70 130, 150 140, 220 158 S 340 130, 400 150 V240 H0 Z" fill={p.far} />
        <path d="M0 200 C 90 168, 180 178, 260 192 S 360 176, 400 186 V240 H0 Z" fill={p.near} />
        <g opacity="0.85">
          <House x={150 + shift} y={176} s={1.1} color={p.house} />
          <House x={166 + shift} y={174} s={1.4} color={p.house} />
          <House x={186 + shift} y={178} s={1} color={p.house} />
        </g>
      </svg>
    </div>
  );
}
