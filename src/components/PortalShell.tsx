import Link from "next/link";
import { Logo } from "./Logo";
import { logout } from "@/app/(auth)/actions";
import type { SessionUser } from "@/lib/auth";

export function PortalShell({
  user,
  nav,
  children,
  label,
}: {
  user: SessionUser;
  nav: React.ReactNode;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b border-line bg-white">
        <div className="px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo href="/" />
            <span className="hidden sm:inline rounded-full bg-sand px-3 py-1 text-xs font-semibold text-ink-soft">{label}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-ink-soft">{user.name}</span>
            <form action={logout}><button className="btn btn-ghost btn-sm">Sign out</button></form>
          </div>
        </div>
      </header>
      <div className="flex-1 md:grid md:grid-cols-[230px_1fr]">
        <nav className="border-b md:border-b-0 md:border-r border-line bg-white/60 px-3 py-3 md:py-6 flex md:flex-col gap-1 overflow-x-auto text-[0.93rem]">
          {nav}
        </nav>
        <div className="min-w-0 px-5 md:px-10 py-8 md:py-10 max-w-6xl">{children}</div>
      </div>
    </div>
  );
}

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-ink-soft hover:bg-sand hover:text-ink">
      {children}
    </Link>
  );
}

export function NavHeading({ children }: { children: React.ReactNode }) {
  return <p className="hidden md:block px-3 pt-5 pb-1 text-[0.7rem] font-bold uppercase tracking-[0.1em] text-ink-faint">{children}</p>;
}

export function PageTitle({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div>
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {sub && <p className="mt-2 text-ink-soft">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, tone, hint }: { label: string; value: string; tone?: "sage" | "plum" | "honey"; hint?: string }) {
  const color = tone === "sage" ? "text-sage" : tone === "plum" ? "text-plum" : tone === "honey" ? "text-honey" : "text-ink";
  return (
    <div className="card p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className={`mt-1 font-serif text-[1.9rem] leading-tight ${color}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-faint">{hint}</p>}
    </div>
  );
}
