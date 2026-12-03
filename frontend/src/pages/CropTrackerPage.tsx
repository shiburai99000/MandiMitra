import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, Search } from 'lucide-react';
import { api } from '../services/api';
import type { Crop, HistoryPoint, Mandi, PriceRecord } from '../types';
import { formatINR, formatShortDate } from '../utils/format';
import { DemoBanner } from '.././components/DemoBanner';
import { ErrorState, LoadingState } from '.././components/LoadingState';

interface CropTrackerPageProps {
  crops: Crop[];
  mandis: Mandi[];
}

export function CropTrackerPage({ crops, mandis }: CropTrackerPageProps) {
  const [selectedCrop, setSelectedCrop] = useState('All');
  const [selectedMandi, setSelectedMandi] = useState('All');
  const [selectedDate, setSelectedDate] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [chartCrop, setChartCrop] = useState('Wheat');
  const [historySeries, setHistorySeries] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPrices = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPrices({
        crop: selectedCrop,
        mandi: selectedMandi,
        date: selectedDate,
        search,
        sort_by: sortBy,
        sort_order: sortOrder,
        limit: 150,
      });
      setPrices(res.prices);
      setAvailableDates(res.available_dates);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load prices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, [selectedCrop, selectedMandi, selectedDate, sortBy, sortOrder]);

  useEffect(() => {
    const targetCrop = selectedCrop !== 'All' ? selectedCrop : chartCrop;
    setChartCrop(targetCrop);
    api
      .getPriceHistory(targetCrop, selectedMandi, 30)
      .then((res) => setHistorySeries(res.series))
      .catch(() => setHistorySeries([]));
  }, [selectedCrop, selectedMandi]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPrices();
  };

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#202820]">Crop Price Tracker</h2>
        <p className="text-sm text-stone-600">
          Search, filter, and sort daily minimum, maximum, and modal prices (₹ per quintal).
        </p>
      </div>

      <DemoBanner />

      {/* Filters */}
      <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crop or mandi..."
              className="w-full rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-forest focus:outline-none"
            />
          </div>

          <select
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
          >
            <option value="All">All Crops ({crops.length})</option>
            {crops.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedMandi}
            onChange={(e) => setSelectedMandi(e.target.value)}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
          >
            <option value="All">All Mandis ({mandis.length})</option>
            {mandis.map((m) => (
              <option key={m.id} value={m.name}>
                {m.name} ({m.location})
              </option>
            ))}
          </select>

          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
          >
            <option value="">All Recent Dates</option>
            {availableDates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-md bg-forest px-3 py-2 text-sm font-medium text-white hover:bg-[#0f3f22]"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCrop('All');
                setSelectedMandi('All');
                setSelectedDate('');
                setSearch('');
              }}
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      {/* Historical Chart for Selected Crop */}
      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#202820]">
              30-Day Price Trend — {chartCrop} ({selectedMandi === 'All' ? 'All Mandis Avg' : selectedMandi})
            </h3>
            <p className="text-xs text-stone-500">Modal price &amp; 7-day moving average (₹/quintal)</p>
          </div>
          {selectedCrop === 'All' && (
            <select
              value={chartCrop}
              onChange={(e) => {
                const c = e.target.value;
                setChartCrop(c);
                api
                  .getPriceHistory(c, selectedMandi, 30)
                  .then((res) => setHistorySeries(res.series))
                  .catch(() => setHistorySeries([]));
              }}
              className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={historySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => formatShortDate(String(v))}
                tick={{ fontSize: 11, fill: '#57534E' }}
              />
              <YAxis tick={{ fontSize: 11, fill: '#57534E' }} domain={['auto', 'auto']} />
              <Tooltip formatter={(val: number) => formatINR(val)} />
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
                name="7-Day MA"
                stroke="#D69E36"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Price Table */}
      {loading ? (
        <LoadingState message="Fetching crop price records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPrices} />
      ) : prices.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white p-10 text-center text-sm text-stone-600">
          No price records match your current filters. Try clearing the search or date filter.
        </div>
      ) : (
        <div className="rounded-lg border border-stone-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3 text-xs text-stone-500">
            <span>Showing {prices.length} records</span>
            <span>Unit: ₹ per quintal (100 kg)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8FAF7] text-xs font-medium text-stone-600">
                <tr className="border-b border-stone-200">
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('crop')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      Crop <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('mandi')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      Mandi <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('min_price')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      Min Price <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('max_price')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      Max Price <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('modal_price')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      Modal Price <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-forest"
                    >
                      Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {prices.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAF7]">
                    <td className="px-4 py-2.5 font-medium text-[#202820]">{row.crop_name}</td>
                    <td className="px-4 py-2.5 text-stone-700">{row.mandi_name}</td>
                    <td className="px-4 py-2.5 text-stone-600">{row.location}</td>
                    <td className="px-4 py-2.5 text-stone-600">{formatINR(row.min_price)}</td>
                    <td className="px-4 py-2.5 text-stone-600">{formatINR(row.max_price)}</td>
                    <td className="px-4 py-2.5 font-semibold text-forest">
                      {formatINR(row.modal_price)}
                    </td>
                    <td className="px-4 py-2.5 text-stone-500">{row.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
