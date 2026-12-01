import Link from "next/link";
import { SignupForm } from "../AuthForms";

export const metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-3xl">Create your account</h1>
      <p className="mt-2 text-ink-soft">You&rsquo;ll use it to apply for a fund, build your page and follow every dollar.</p>
      <div className="mt-8"><SignupForm next={next} /></div>
      <p className="mt-6 text-sm text-ink-soft">
        Already have an account? <Link href="/login" className="font-semibold text-navy hover:underline">Sign in</Link>
      </p>
    </>
  );
}
