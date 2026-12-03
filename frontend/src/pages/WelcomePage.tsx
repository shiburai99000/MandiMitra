import {
  ArrowRight,
  Calculator,
  Compass,
  LayoutDashboard,
  Scale,
  ShieldCheck,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import type { PageId } from '../types';

interface WelcomePageProps {
  onNavigate: (page: PageId) => void;
  cropCount: number;
  mandiCount: number;
  latestDate: string;
}

const FEATURES: Array<{
  page: PageId;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
}> = [
  {
    page: 'dashboard',
    title: 'Market Dashboard',
    description: 'View daily market KPIs, price trends, and top-performing crops at a glance.',
    icon: LayoutDashboard,
    badge: 'Overview',
  },
  {
    page: 'tracker',
    title: 'Crop Price Tracker',
    description: 'Filter daily min, max, and modal prices across crops and regional mandis.',
    icon: Sprout,
    badge: 'Daily Rates',
  },
  {
    page: 'comparison',
    title: 'Mandi Comparison',
    description: 'Compare nearby mandis by net expected return after transport and storage costs.',
    icon: Scale,
    badge: 'Net Return',
  },
  {
    page: 'advisor',
    title: 'Selling Advisor',
    description: 'Get explainable SELL NOW, WAIT, or UNCERTAIN recommendations backed by signals.',
    icon: Compass,
    badge: 'Decision Support',
  },
  {
    page: 'calculator',
    title: 'Profit Calculator',
    description: 'Estimate gross revenue, total expenses, and net profit across mandi scenarios.',
    icon: Calculator,
    badge: 'Profitability',
  },
  {
    page: 'history',
    title: 'Historical Analysis',
    description: 'Inspect 45-day price movements with 7-day and 30-day moving averages.',
    icon: TrendingUp,
    badge: 'Trends',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Track Today’s Modal Prices',
    detail: 'Check current crop rates across mandis and spot where demand is strongest.',
  },
  {
    step: '02',
    title: 'Factor Transport & Storage',
    detail: 'Compare true net profit per quintal instead of relying on headline prices alone.',
  },
  {
    step: '03',
    title: 'Decide With Confidence',
    detail: 'Review moving-average trends and explainable advisor signals before selling.',
  },
];

export function WelcomePage({
  onNavigate,
  cropCount,
  mandiCount,
  latestDate,
}: WelcomePageProps) {
  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="rounded-xl bg-gradient-to-br from-forest to-[#1b6b3a] text-white p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium tracking-wide text-emerald-50">
            <ShieldCheck className="h-3.5 w-3.5 text-amberaccent" />
            <span>MandiMitra • Smart Agricultural Market Intelligence</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
            Sell Smarter. Maximize Every Quintal.
          </h2>

          <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed">
            Welcome to <strong>MandiMitra</strong>. Track daily mandi prices, compare nearby
            markets on net expected return after transport and storage costs, and evaluate
            explainable selling recommendations tailored for Indian farmers.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 rounded-md bg-amberaccent px-4 py-2.5 text-sm font-semibold text-charcoal shadow-sm hover:bg-[#c58e2b] transition-colors"
            >
              <span>Open Market Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              <Compass className="h-4 w-4" />
              <span>Try Selling Advisor</span>
            </button>
          </div>
        </div>

        {/* Quick Metrics Strip */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/15 pt-6">
          <div className="rounded-lg bg-white/10 px-4 py-3">
            <div className="text-xs text-emerald-100/80">Tracked Crops</div>
            <div className="mt-1 text-xl font-bold">{cropCount || 7}</div>
          </div>
          <div className="rounded-lg bg-white/10 px-4 py-3">
            <div className="text-xs text-emerald-100/80">Connected Mandis</div>
            <div className="mt-1 text-xl font-bold">{mandiCount || 5}</div>
          </div>
          <div className="rounded-lg bg-white/10 px-4 py-3">
            <div className="text-xs text-emerald-100/80">Latest Market Date</div>
            <div className="mt-1 text-xl font-bold">{latestDate || '2026-12-03'}</div>
          </div>
          <div className="rounded-lg bg-white/10 px-4 py-3">
            <div className="text-xs text-emerald-100/80">Price History</div>
            <div className="mt-1 text-xl font-bold">45 Days</div>
          </div>
        </div>
      </section>

      {/* Feature Navigation Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-charcoal">Explore MandiMitra Tools</h3>
            <p className="text-sm text-stone-600">
              Select any module below to inspect prices, compare markets, or calculate profit.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="group text-left rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:border-agri hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-forest group-hover:bg-forest group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                      {item.badge}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-base font-semibold text-charcoal group-hover:text-forest transition-colors">
                      {item.title}
                    </h4>
                    <p className="mt-1 text-sm text-stone-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-agri group-hover:text-forest">
                  <span>Open {item.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-charcoal">How MandiMitra Works</h3>
          <p className="text-sm text-stone-600">
            Three simple steps from checking daily mandi rates to making a selling decision.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((s) => (
            <div key={s.step} className="rounded-lg border border-stone-100 bg-canvas p-4 space-y-1.5">
              <div className="text-xs font-bold tracking-wider text-agri">STEP {s.step}</div>
              <div className="text-sm font-semibold text-charcoal">{s.title}</div>
              <p className="text-xs text-stone-600 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
