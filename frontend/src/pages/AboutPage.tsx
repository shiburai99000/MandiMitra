import { AlertTriangle, BookOpen, Database, Scale, ShieldCheck } from 'lucide-react';
import { DemoBanner } from '.././components/DemoBanner';

export function AboutPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#202820]">About MandiMitra</h2>
        <p className="text-sm text-stone-600">
          Smart Mandi Price Tracker &amp; Farmer Selling Advisor.
        </p>
      </div>

      <DemoBanner />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-forest">
            <BookOpen className="h-4 w-4" />
            <span>Purpose &amp; Farmer Focus</span>
          </div>
          <p className="text-sm text-stone-700 leading-relaxed">
            MandiMitra helps Indian farmers evaluate agricultural market prices transparently. Instead of relying solely on the highest quoted mandi rate, farmers can factor in transportation, storage costs, crop perishability, and recent historical price movements before deciding where and when to sell.
          </p>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-forest">
            <Scale className="h-4 w-4" />
            <span>Explainable Selling Advisor</span>
          </div>
          <p className="text-sm text-stone-700 leading-relaxed">
            The Selling Advisor uses a deterministic, rule-based engine powered by Pandas and NumPy. It evaluates 7-day and 30-day moving averages, 14-day price volatility, perishability, and the cost of waiting for a chosen horizon to output <strong>SELL NOW</strong>, <strong>WAIT</strong>, or <strong>UNCERTAIN</strong> with plain-English reasons.
          </p>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-forest">
            <Database className="h-4 w-4" />
            <span>Data Architecture</span>
          </div>
          <p className="text-sm text-stone-700 leading-relaxed">
            The backend runs on Python Flask with SQLite storage and CSV import support. All prices are normalized in ₹ per quintal (100 kg). In this prototype, 45 days of synthetic market records across 7 crops and 5 Indian mandis are seeded for demonstration.
          </p>
        </div>

        <div className="rounded-lg border border-amberaccent/40 bg-amberaccent/5 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#6B470C]">
            <AlertTriangle className="h-4 w-4 text-amberaccent" />
            <span>Limitations &amp; Responsible Use</span>
          </div>
          <ul className="space-y-1.5 text-xs text-stone-700 list-disc pl-4">
            <li>Historical price trends do not guarantee future market prices.</li>
            <li>Weather shocks, mandi arrival volumes, and export/MSP policy shifts are not modeled.</li>
            <li>Confidence levels reflect historical signal consistency, not prediction probability.</li>
            <li>Live AGMARKNET / e-NAM API integration can replace the CSV seed pipeline in production.</li>
          </ul>
        </div>
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm flex items-center gap-3 text-xs text-stone-600">
        <ShieldCheck className="h-5 w-5 text-agri shrink-0" />
        <span>
          Built with React, TypeScript, Tailwind CSS, Recharts, Lucide React, Python Flask, Pandas, NumPy, and SQLite.
        </span>
      </div>
    </div>
  );
}
