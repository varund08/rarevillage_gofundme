import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between bg-plum text-white p-12">
        <div className="[&_*]:!text-white"><Logo /></div>
        <div>
          <p className="font-serif text-4xl leading-tight max-w-md">&ldquo;At 3 a.m. I can open the portal and see exactly where we stand. That peace of mind matters.&rdquo;</p>
          <p className="mt-4 text-white/70 text-sm">What we want every family to be able to say</p>
        </div>
        <p className="text-xs text-white/50">Rare Village Foundation · 501(c)(3)</p>
      </div>
      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm">
          <div className="md:hidden mb-10"><Logo /></div>
          {children}
        </div>
      </div>
    </div>
  );
}
