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
import { ArrowDownRight, ArrowUpRight, Compass, MapPin, Sprout, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import type { DashboardResponse, PageId } from '../types';
import { formatINR, formatPct, formatShortDate } from '../utils/format';
import { DemoBanner } from '.././components/DemoBanner';
import { ErrorState, LoadingState } from '.././components/LoadingState';

interface DashboardPageProps {
  selectedLocation: string;
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({ selectedLocation, onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getDashboard(selectedLocation);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [selectedLocation]);

  if (loading) return <LoadingState message="Loading market overview..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;
  if (!data) return null;

  const badgeStyle = (rec: string) => {
    if (rec === 'SELL NOW') return 'bg-forest/10 text-forest border-forest/30';
    if (rec === 'WAIT') return 'bg-agri/15 text-agri border-agri/30';
    return 'bg-amberaccent/15 text-[#8B5E12] border-amberaccent/40';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#202820]">Market Intelligence Dashboard</h2>
          <p className="text-sm text-stone-600">
            Daily summary across tracked agricultural commodities and regional mandis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="inline-flex items-center gap-1.5 rounded-md bg-forest px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0f3f22]"
          >
            <Compass className="h-3.5 w-3.5" />
            Open Selling Advisor
          </button>
          <button
            type="button"
            onClick={() => onNavigate('calculator')}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-[#202820] hover:bg-stone-50"
          >
            Calculate Profit
          </button>
        </div>
      </div>

      <DemoBanner />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500">
            <span>Crops Tracked</span>
            <Sprout className="h-4 w-4 text-agri" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#202820]">{data.kpis.total_crops}</div>
          <div className="mt-1 text-xs text-stone-500">Cereals, vegetables &amp; fruits</div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500">
            <span>Available Mandis</span>
            <MapPin className="h-4 w-4 text-forest" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#202820]">{data.kpis.total_mandis}</div>
          <div className="mt-1 text-xs text-stone-500">Regional APMC &amp; wholesale markets</div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500">
            <span>Today&apos;s Average Price</span>
            <TrendingUp className="h-4 w-4 text-agri" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#202820]">
            {formatINR(data.kpis.average_price)}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Per quintal ({selectedLocation === 'All' ? 'All locations' : selectedLocation})
          </div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500">
            <span>Highest Crop Price</span>
            <ArrowUpRight className="h-4 w-4 text-amberaccent" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-forest">
            {formatINR(data.kpis.highest_price)}
          </div>
          <div className="mt-1 text-xs text-stone-600 truncate">
            {data.kpis.highest_price_crop} at {data.kpis.highest_price_mandi}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Crop Price Trend Chart */}
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#202820]">
                14-Day Crop Price Trend (₹ / Quintal)
              </h3>
              <p className="text-xs text-stone-500">Average modal price across tracked mandis</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-forest hover:underline"
            >
              Full Analysis
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trend_chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => formatShortDate(String(v))}
                  tick={{ fontSize: 11, fill: '#57534E' }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#57534E' }} />
                <Tooltip
                  formatter={(value: number) => [formatINR(value), '']}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Wheat" stroke="#14532D" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Rice" stroke="#27864A" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Tomato" stroke="#DC2626" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Onion" stroke="#D69E36" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Market Comparison Chart */}
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#202820]">
                Mandi Average Price vs Transport Cost
              </h3>
              <p className="text-xs text-stone-500">
                Latest average modal price &amp; transport expense per quintal
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="text-xs font-medium text-forest hover:underline"
            >
              Compare Net Returns
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.market_comparison_chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis
                  dataKey="mandi_name"
                  tick={{ fontSize: 11, fill: '#57534E' }}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                  height={45}
                />
                <YAxis tick={{ fontSize: 11, fill: '#57534E' }} />
                <Tooltip formatter={(value: number) => formatINR(value)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="avg_modal" name="Avg Modal Price" fill="#14532D" radius={[3, 3, 0, 0]} />
                <Bar
                  dataKey="transport_cost_per_quintal"
                  name="Transport Cost"
                  fill="#D69E36"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sell / Wait Recommendation Summary & Crop-wise Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#202820]">Sell / Wait Advisor Summary</h3>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="text-xs font-medium text-forest hover:underline"
            >
              Details
            </button>
          </div>
          <div className="space-y-3">
            {data.advisor_summaries.map((item) => (
              <div key={item.crop} className="rounded-md border border-stone-200 bg-[#F8FAF7] p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[#202820]">{item.crop}</div>
                    <div className="text-xs text-stone-500">
                      {item.mandi} • {formatINR(item.current_price)}/qtl
                    </div>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 text-xs font-semibold ${badgeStyle(
                      item.recommendation
                    )}`}
                  >
                    {item.recommendation}
                  </span>
                </div>
                <p className="mt-2 text-xs text-stone-600 line-clamp-2">{item.primary_reason}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Crop-wise Market Overview */}
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#202820]">Crop-wise Market Overview</h3>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="text-xs font-medium text-forest hover:underline"
            >
              View All Records
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-2 pr-3">Crop</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Latest Avg</th>
                  <th className="py-2 pr-3">7-Day MA</th>
                  <th className="py-2 pr-3">7-Day Move</th>
                  <th className="py-2">Range (Min–Max)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.crop_overview.map((c) => {
                  const isUp = (c.change_7d_pct ?? 0) >= 0;
                  return (
                    <tr key={c.crop_name} className="hover:bg-[#F8FAF7]">
                      <td className="py-2.5 pr-3 font-medium text-[#202820]">{c.crop_name}</td>
                      <td className="py-2.5 pr-3 text-stone-600">{c.category}</td>
                      <td className="py-2.5 pr-3 font-semibold text-forest">
                        {formatINR(c.latest_modal_price)}
                      </td>
                      <td className="py-2.5 pr-3 text-stone-700">{formatINR(c.ma_7)}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-0.5 font-medium ${
                            isUp ? 'text-agri' : 'text-red-700'
                          }`}
                        >
                          {isUp ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {formatPct(c.change_7d_pct)}
                        </span>
                      </td>
                      <td className="py-2.5 text-stone-600">
                        {formatINR(c.lowest_price)} – {formatINR(c.highest_price)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Price Records Table */}
      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#202820]">Recent Mandi Price Records</h3>
            <p className="text-xs text-stone-500">
              Latest entries for {data.latest_date} (₹ per quintal)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="rounded-md border border-stone-200 px-3 py-1.5 text-xs font-medium text-[#202820] hover:bg-stone-50"
          >
            Filter &amp; Search
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs font-medium text-stone-500">
                <th className="py-2 pr-3">Crop</th>
                <th className="py-2 pr-3">Mandi</th>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 pr-3">Min Price</th>
                <th className="py-2 pr-3">Max Price</th>
                <th className="py-2 pr-3">Modal Price</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.recent_prices.map((row, idx) => (
                <tr key={`${row.crop_name}-${row.mandi_name}-${idx}`} className="hover:bg-[#F8FAF7]">
                  <td className="py-2.5 pr-3 font-medium text-[#202820]">{row.crop_name}</td>
                  <td className="py-2.5 pr-3 text-stone-700">{row.mandi_name}</td>
                  <td className="py-2.5 pr-3 text-stone-600">{row.location}</td>
                  <td className="py-2.5 pr-3 text-stone-600">{formatINR(row.min_price)}</td>
                  <td className="py-2.5 pr-3 text-stone-600">{formatINR(row.max_price)}</td>
                  <td className="py-2.5 pr-3 font-semibold text-forest">
                    {formatINR(row.modal_price)}
                  </td>
                  <td className="py-2.5 text-stone-500">{row.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
