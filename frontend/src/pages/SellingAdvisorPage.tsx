import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../services/api';
import type { AdvisorResponse, Crop, DemoScenario, Mandi } from '../types';
import { formatINR, formatPct } from '../utils/format';
import { DemoBanner } from '.././components/DemoBanner';
import { ErrorState, LoadingState } from '.././components/LoadingState';

interface SellingAdvisorPageProps {
  crops: Crop[];
  mandis: Mandi[];
}

export function SellingAdvisorPage({ crops, mandis }: SellingAdvisorPageProps) {
  const [selectedCrop, setSelectedCrop] = useState('Tomato');
  const [selectedMandi, setSelectedMandi] = useState('Azadpur Mandi');
  const [quantity, setQuantity] = useState(20);
  const [holdingDays, setHoldingDays] = useState(7);
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [activeScenarioLabel, setActiveScenarioLabel] = useState<string | null>(null);

  const [result, setResult] = useState<AdvisorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runAdvisor = async (
    crop = selectedCrop,
    mandi = selectedMandi,
    qty = quantity,
    days = holdingDays
  ) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAdvisorRecommendation({
        crop,
        mandi,
        quantity_quintals: qty,
        holding_days: days,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recommendation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .getScenarios()
      .then((res) => setScenarios(res.scenarios))
      .catch(() => setScenarios([]));
    runAdvisor('Tomato', 'Azadpur Mandi', 20, 7);
  }, []);

  const loadScenario = (sc: DemoScenario) => {
    setSelectedCrop(sc.crop);
    setSelectedMandi(sc.mandi);
    setQuantity(sc.quantity_quintals);
    setHoldingDays(sc.holding_days);
    setActiveScenarioLabel(sc.label);
    runAdvisor(sc.crop, sc.mandi, sc.quantity_quintals, sc.holding_days);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveScenarioLabel(null);
    runAdvisor();
  };

  const recStyles = (rec: AdvisorResponse['recommendation']) => {
    if (rec === 'SELL NOW') {
      return {
        border: 'border-forest/40',
        bg: 'bg-forest/5',
        badge: 'bg-forest text-white',
        icon: CheckCircle2,
        iconColor: 'text-forest',
      };
    }
    if (rec === 'WAIT') {
      return {
        border: 'border-agri/40',
        bg: 'bg-agri/10',
        badge: 'bg-agri text-white',
        icon: Clock,
        iconColor: 'text-agri',
      };
    }
    return {
      border: 'border-amberaccent/50',
      bg: 'bg-amberaccent/10',
      badge: 'bg-amberaccent text-white',
      icon: HelpCircle,
      iconColor: 'text-[#8B5E12]',
    };
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#202820]">Explainable Selling Advisor</h2>
        <p className="text-sm text-stone-600">
          Rule-based analysis comparing recent price trends, moving averages, volatility, and storage expenses.
        </p>
      </div>

      <DemoBanner label="DEMO DATA & DEMONSTRATION SCENARIOS: Historical trends are shown for decision support and do not predict future market prices." />

      {/* Demonstration Scenarios */}
      {scenarios.length > 0 && (
        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Demonstration Scenarios (Synthetic Demo)
            </h3>
            {activeScenarioLabel && (
              <span className="text-xs font-medium text-forest">Loaded: {activeScenarioLabel}</span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {scenarios.map((sc) => (
              <div
                key={sc.id}
                className="flex flex-col justify-between rounded-md border border-stone-200 bg-[#F8FAF7] p-3.5"
              >
                <div>
                  <div className="text-sm font-semibold text-[#202820]">{sc.label}</div>
                  <p className="mt-1 text-xs text-stone-600">{sc.description}</p>
                </div>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => loadScenario(sc)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-forest bg-white px-3 py-1.5 text-xs font-medium text-forest hover:bg-forest hover:text-white transition-colors"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Run {sc.crop} Demo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Advisor Input Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Crop</label>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.perishability} perishability)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Mandi</label>
            <select
              value={selectedMandi}
              onChange={(e) => setSelectedMandi(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            >
              {mandis.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} ({m.location})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Quantity (Quintals)
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Wait Horizon (Days)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={holdingDays}
              onChange={(e) => setHoldingDays(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="rounded-md bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-[#0f3f22]"
          >
            Analyze Selling Option
          </button>
        </div>
      </form>

      {/* Output */}
      {loading ? (
        <LoadingState message="Evaluating historical trends and holding costs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => runAdvisor()} />
      ) : result ? (
        <div className="space-y-5">
          {(() => {
            const st = recStyles(result.recommendation);
            const RecIcon = st.icon;
            return (
              <div className={`rounded-lg border p-5 ${st.border} ${st.bg}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <RecIcon className={`h-7 w-7 ${st.iconColor}`} />
                    <div>
                      <div className="text-xs font-medium text-stone-600">
                        Recommendation for {result.crop} at {result.mandi}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2.5">
                        <span className={`rounded px-2.5 py-0.5 text-sm font-semibold ${st.badge}`}>
                          {result.recommendation}
                        </span>
                        <span className="text-xs font-medium text-stone-700">
                          Signal Confidence: <strong>{result.confidence_level}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-xs text-stone-600">
                    <div>Quantity: {result.quantity_quintals} quintals</div>
                    <div>Evaluated Holding Window: {result.holding_days} days</div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">Current Market Price</div>
              <div className="mt-1 text-xl font-semibold text-[#202820]">
                {formatINR(result.current_price)}/qtl
              </div>
              <div className="mt-1 text-xs text-stone-500">
                Direction: {result.recent_direction} ({formatPct(result.change_7d_pct)} / 7d)
              </div>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">Moving Averages</div>
              <div className="mt-1 text-xl font-semibold text-[#202820]">
                {formatINR(result.ma_7)} <span className="text-xs font-normal text-stone-500">(7d)</span>
              </div>
              <div className="mt-1 text-xs text-stone-500">
                30-Day MA: {formatINR(result.ma_30)} • Volatility: {result.volatility_pct ?? '—'}%
              </div>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">
                Estimated Cost of Waiting ({result.holding_days}d)
              </div>
              <div className="mt-1 text-xl font-semibold text-red-700">
                {formatINR(result.estimated_cost_of_waiting)}
              </div>
              <div className="mt-1 text-xs text-stone-500">
                {formatINR(result.estimated_cost_of_waiting_per_quintal)}/qtl storage expense
              </div>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">Estimated Net Return (Sell Now)</div>
              <div className="mt-1 text-xl font-semibold text-forest">
                {formatINR(result.estimated_net_return)}
              </div>
              <div className="mt-1 text-xs text-stone-500">
                After {formatINR(result.transport_cost_total)} transport cost
              </div>
            </div>
          </div>

          {/* Reasons & Limitations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-[#202820] mb-3">
                Reasons Behind Recommendation
              </h3>
              <ul className="space-y-2.5 text-sm text-stone-700">
                {result.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-forest shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-amberaccent/40 bg-amberaccent/5 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="h-4 w-4 text-[#8B5E12]" />
                <h3 className="text-sm font-semibold text-[#6B470C]">
                  Data Limitations &amp; Transparency
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-stone-700">
                {result.data_limitations.map((lim, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 text-amberaccent shrink-0" />
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
