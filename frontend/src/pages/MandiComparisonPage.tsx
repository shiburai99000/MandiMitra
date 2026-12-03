import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import type { Crop, MarketComparisonResponse } from '../types';
import { formatINR } from '../utils/format';
import { DemoBanner } from '.././components/DemoBanner';
import { ErrorState, LoadingState } from '.././components/LoadingState';

export function MandiComparisonPage({ crops }: { crops: Crop[] }) {
  const [selectedCrop, setSelectedCrop] = useState('Wheat');
  const [quantity, setQuantity] = useState(20);
  const [storageDays, setStorageDays] = useState(2);
  const [data, setData] = useState<MarketComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadComparison = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.compareMarkets(selectedCrop, quantity, storageDays);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compare mandis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComparison();
  }, [selectedCrop, quantity, storageDays]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#202820]">Mandi Comparison</h2>
        <p className="text-sm text-stone-600">
          Compare nearby agricultural markets by net expected revenue after subtracting transport and storage costs.
        </p>
      </div>

      <DemoBanner />

      {/* Controls */}
      <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Select Crop</label>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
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
              Expected Storage Duration (Days)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={storageDays}
              onChange={(e) => setStorageDays(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Comparing mandi net returns..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadComparison} />
      ) : data ? (
        <>
          {/* Best Net Return Callout */}
          <div className="rounded-lg border border-agri/40 bg-agri/10 p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Award className="h-5 w-5 text-forest shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-forest">
                  Best Net-Return Option: {data.best_net_mandi}
                </div>
                <p className="text-xs text-stone-700 mt-0.5">
                  {data.best_net_mandi !== data.highest_nominal_mandi
                    ? `Note: ${data.highest_nominal_mandi} has a higher displayed modal price, but ${data.best_net_mandi} yields a higher net return after transport & storage expenses.`
                    : `${data.best_net_mandi} offers both the strongest net return after transport and storage expenses for ${data.quantity_quintals} quintals of ${data.crop}.`}
                </p>
              </div>
            </div>
            <div className="text-xs font-medium text-stone-600">Date: {data.date}</div>
          </div>

          {/* Comparison Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.comparisons.map((m) => (
              <div
                key={m.mandi_name}
                className={`rounded-lg border bg-white p-4 shadow-sm ${
                  m.is_best_net_return ? 'border-forest ring-1 ring-forest' : 'border-stone-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#202820]">{m.mandi_name}</h3>
                    <p className="text-xs text-stone-500">
                      {m.location}, {m.state} • {m.distance_km} km
                    </p>
                  </div>
                  {m.is_best_net_return && (
                    <span className="inline-flex items-center gap-1 rounded bg-forest px-2 py-0.5 text-[11px] font-medium text-white">
                      <CheckCircle2 className="h-3 w-3" />
                      Best Net
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Current Modal Price</span>
                    <span className="font-medium text-[#202820]">{formatINR(m.modal_price)}/qtl</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Gross Revenue ({m.quantity_quintals} qtl)</span>
                    <span className="font-medium text-[#202820]">{formatINR(m.gross_revenue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Transportation Cost</span>
                    <span className="text-red-700">- {formatINR(m.transport_cost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Storage Cost ({m.storage_days}d)</span>
                    <span className="text-red-700">- {formatINR(m.storage_cost)}</span>
                  </div>
                  <div className="border-t border-stone-200 pt-2 flex justify-between text-sm font-semibold">
                    <span className="text-[#202820]">Net Expected Revenue</span>
                    <span className="text-forest">{formatINR(m.net_expected_revenue)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#202820] mb-4">
              Gross Revenue vs Costs vs Net Expected Revenue ({data.crop})
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.comparisons}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                  <XAxis dataKey="mandi_name" tick={{ fontSize: 11, fill: '#57534E' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#57534E' }} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="gross_revenue" name="Gross Revenue" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                  <Bar
                    dataKey="net_expected_revenue"
                    name="Net Expected Revenue"
                    fill="#14532D"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar dataKey="transport_cost" name="Transport Cost" fill="#D69E36" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
