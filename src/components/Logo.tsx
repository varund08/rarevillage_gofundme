import Link from "next/link";
import Image from "next/image";
import logo from "../../public/brand/rare-village-logo.png";

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-3" aria-label="Rare Village Giving home">
      <Image
        src={logo}
        alt="Rare Village Foundation"
        priority
        className={`h-10 w-auto ${light ? "brightness-0 invert" : ""}`}
      />
      <span className={`hidden sm:inline border-l pl-3 text-[0.8rem] font-semibold uppercase tracking-[0.12em] ${light ? "border-white/30 text-white/80" : "border-line text-ink-faint"}`}>
        Giving
      </span>
    </Link>
  );
}
