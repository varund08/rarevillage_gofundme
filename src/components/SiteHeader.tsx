import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { Logo } from "./Logo";

export async function SiteHeader() {
  const user = await currentUser();
  return (
    <header className="border-b border-line/70 bg-cream/90 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between gap-4">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2 text-[0.93rem]">
          <Link href="/funds" className="hidden sm:block px-3 py-2 text-ink-soft hover:text-ink">Families</Link>
          <Link href="/how-it-works" className="hidden md:block px-3 py-2 text-ink-soft hover:text-ink">How it works</Link>
          <Link href="/apply" className="hidden md:block px-3 py-2 text-ink-soft hover:text-ink">Start a fund</Link>
          {user ? (
            <Link href={user.role === "ADMIN" ? "/admin" : "/dashboard"} className="btn btn-ghost btn-sm ml-1">
              My portal
            </Link>
          ) : (
            <Link href="/login" className="whitespace-nowrap px-2 sm:px-3 py-2 text-ink-soft hover:text-ink">Sign in</Link>
          )}
          <Link href="/funds" className="btn btn-primary btn-sm ml-1">Donate</Link>
        </nav>
      </div>
    </header>
  );
}
