import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center px-5 py-24 text-center">
      <div>
        <p className="font-serif text-6xl text-coral/80">404</p>
        <h1 className="mt-3 text-3xl">We couldn&rsquo;t find that page.</h1>
        <p className="mt-2 text-ink-soft">It may have moved, or the family&rsquo;s page may not be public yet.</p>
        <Link href="/" className="btn btn-plum mt-8">Go home</Link>
      </div>
    </div>
  );
}
