import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { Crop, Mandi, PriceHistoryResponse } from '../types';
import { formatINR, formatPct, formatShortDate } from '../utils/format';
import { DemoBanner } from '.././components/DemoBanner';
import { ErrorState, LoadingState } from '.././components/LoadingState';

interface HistoricalAnalysisPageProps {
  crops: Crop[];
  mandis: Mandi[];
}

export function HistoricalAnalysisPage({ crops, mandis }: HistoricalAnalysisPageProps) {
  const [crop, setCrop] = useState('Tomato');
  const [mandi, setMandi] = useState('All');
  const [days, setDays] = useState(45);
  const [data, setData] = useState<PriceHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPriceHistory(crop, mandi, days);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load price history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [crop, mandi, days]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#202820]">Historical Price Analysis</h2>
        <p className="text-sm text-stone-600">
          Examine daily price history, 7-day and 30-day moving averages, volatility, and market spreads.
        </p>
      </div>

      <DemoBanner />

      {/* Controls */}
      <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Crop</label>
            <select
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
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
            <label className="block text-xs font-medium text-stone-600 mb-1">Mandi Scope</label>
            <select
              value={mandi}
              onChange={(e) => setMandi(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            >
              <option value="All">All Mandis (Average)</option>
              {mandis.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} ({m.location})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Time Window</label>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
            >
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={45}>Last 45 Days</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Analyzing historical price series..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHistory} />
      ) : data ? (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">Latest Modal</div>
              <div className="mt-1 text-lg font-semibold text-forest">
                {formatINR(data.summary.latest_price)}
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">7-Day MA</div>
              <div className="mt-1 text-lg font-semibold text-[#202820]">
                {formatINR(data.summary.ma_7)}
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">30-Day MA</div>
              <div className="mt-1 text-lg font-semibold text-[#202820]">
                {formatINR(data.summary.ma_30)}
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">7-Day / 30-Day Change</div>
              <div className="mt-1 text-sm font-semibold text-[#202820]">
                {formatPct(data.summary.change_7d_pct)} / {formatPct(data.summary.change_30d_pct)}
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">Period Low – High</div>
              <div className="mt-1 text-sm font-semibold text-[#202820]">
                {formatINR(data.summary.lowest_price)} – {formatINR(data.summary.highest_price)}
              </div>
            </div>
          </div>

          {/* Moving Average Trend Chart */}
          <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#202820] mb-1">
              {data.crop} — Daily Modal Price &amp; Moving Averages ({data.mandi})
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Tracks daily modal price alongside 7-day and 30-day moving averages (₹/quintal).
            </p>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => formatShortDate(String(v))}
                    tick={{ fontSize: 11, fill: '#57534E' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#57534E' }} domain={['auto', 'auto']} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="modal_price"
                    name="Modal Price"
                    stroke="#14532D"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ma_7"
                    name="7-Day Moving Avg"
                    stroke="#27864A"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ma_30"
                    name="30-Day Moving Avg"
                    stroke="#D69E36"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Market Comparison for Crop */}
          <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#202820] mb-4">
              Latest Mandi Spread for {data.crop} ({data.latest_date})
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.market_comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                  <XAxis dataKey="mandi_name" tick={{ fontSize: 11, fill: '#57534E' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#57534E' }} domain={['auto', 'auto']} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="min_price" name="Min Price" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="modal_price" name="Modal Price" fill="#14532D" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="max_price" name="Max Price" fill="#27864A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
