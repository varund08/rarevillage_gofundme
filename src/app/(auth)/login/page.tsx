import Link from "next/link";
import { LoginForm } from "../AuthForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-3xl">Welcome back</h1>
      <p className="mt-2 text-ink-soft">Sign in to your family portal.</p>
      <div className="mt-8"><LoginForm next={next} /></div>
      <p className="mt-6 text-sm text-ink-soft">
        New to Rare Village? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-navy hover:underline">Create an account</Link>
      </p>
    </>
  );
}
