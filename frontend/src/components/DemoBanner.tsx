import { Info } from 'lucide-react';

interface DemoBannerProps {
  compact?: boolean;
  label?: string;
}

export function DemoBanner({
  compact = false,
  label = 'DEMO DATA: Simulated 45-day Indian mandi dataset for evaluation. Not live AGMARKNET feed.',
}: DemoBannerProps) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-amberaccent/40 bg-amberaccent/10 px-2 py-0.5 text-xs font-medium text-[#8B5E12]">
        <Info className="h-3.5 w-3.5 text-amberaccent" />
        DEMO DATA
      </span>
    );
  }

  return (
    <div className="flex items-start gap-2.5 rounded-md border border-amberaccent/40 bg-amberaccent/10 px-3.5 py-2.5 text-xs text-[#6B470C]">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amberaccent" />
      <span>{label}</span>
    </div>
  );
}
