import Link from "next/link";
import { FundCover } from "./FundCover";
import { ProgressBar } from "./Progress";
import { formatCents } from "@/lib/money";

type Props = {
  fund: { slug: string; name: string; beneficiaryName: string; tagline: string; diagnosis: string; coverImageId: string | null; coverIsLogo: boolean; goalCents: number; location: string | null };
  raised: number;
};

export function FundCard({ fund, raised }: Props) {
  return (
    <Link href={`/f/${fund.slug}`} className="group block">
      <FundCover imageId={fund.coverImageId} isLogo={fund.coverIsLogo} name={fund.beneficiaryName} className="aspect-[4/3] transition-opacity group-hover:opacity-90" />
      <div className="pt-4">
        {fund.diagnosis && <p className="text-xs font-semibold text-ink-faint uppercase tracking-wide">{fund.diagnosis}</p>}
        <h3 className="mt-1 text-xl leading-snug group-hover:text-navy">{fund.name}</h3>
        {fund.tagline && <p className="mt-1.5 text-sm text-ink-soft line-clamp-2">{fund.tagline}</p>}
        <div className="mt-4"><ProgressBar value={raised} max={fund.goalCents} size="sm" /></div>
        <p className="mt-2 text-sm">
          <span className="font-semibold">{formatCents(raised, { whole: true })}</span>
          {fund.goalCents > 0 && <span className="text-ink-faint"> of {formatCents(fund.goalCents, { whole: true })}</span>}
        </p>
      </div>
    </Link>
  );
}
