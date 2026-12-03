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
import { Calculator } from 'lucide-react';
import { api } from '../services/api';
import type { Crop, Mandi, ProfitResponse } from '../types';
import { formatINR } from '../utils/format';
import { DemoBanner } from '.././components/DemoBanner';
import { ErrorState, LoadingState } from '.././components/LoadingState';

interface ProfitCalculatorPageProps {
  crops: Crop[];
  mandis: Mandi[];
}

export function ProfitCalculatorPage({ crops, mandis }: ProfitCalculatorPageProps) {
  const [crop, setCrop] = useState('Wheat');
  const [mandi, setMandi] = useState('Azadpur Mandi');
  const [quantity, setQuantity] = useState(25);
  const [sellingPrice, setSellingPrice] = useState(2550);
  const [transportCost, setTransportCost] = useState(2750);
  const [storageCost, setStorageCost] = useState(1500);
  const [otherExpenses, setOtherExpenses] = useState(600);
  const [storageDays, setStorageDays] = useState(5);

  const [result, setResult] = useState<ProfitResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-fill realistic price & costs when crop or mandi changes
  useEffect(() => {
    const selectedMandiObj = mandis.find((m) => m.name === mandi);
    if (selectedMandiObj) {
      setTransportCost(Math.round(selectedMandiObj.transport_cost_per_quintal * quantity));
      setStorageCost(
        Math.round(selectedMandiObj.storage_cost_per_quintal_day * storageDays * quantity)
      );
    }
    api
      .getPrices({ crop, mandi, limit: 1 })
      .then((res) => {
        if (res.prices.length > 0) {
          setSellingPrice(Math.round(res.prices[0].modal_price));
        }
      })
      .catch(() => {});
  }, [crop, mandi]);

  const calculate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.calculateProfit({
        crop,
        mandi,
        quantity_quintals: quantity,
        selling_price: sellingPrice,
        transport_cost: transportCost,
        storage_cost: storageCost,
        other_expenses: otherExpenses,
        storage_days: storageDays,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculate();
  }, [crop, mandi, quantity, sellingPrice, transportCost, storageCost, otherExpenses, storageDays]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#202820]">Net Profit Calculator</h2>
        <p className="text-sm text-stone-600">
          Calculate gross revenue, total expenses, and net profit, and compare scenarios across mandis.
        </p>
      </div>

      <DemoBanner />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Inputs */}
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#202820]">
            <Calculator className="h-4 w-4 text-forest" />
            <span>Sale &amp; Expense Inputs</span>
          </div>

          <div className="space-y-3">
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
              <label className="block text-xs font-medium text-stone-600 mb-1">Selected Mandi</label>
              <select
                value={mandi}
                onChange={(e) => setMandi(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
              >
                {mandis.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name} ({m.location})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Quantity (Quintals)
                </label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Selling Price (₹/qtl)
                </label>
                <input
                  type="number"
                  min={0}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Transportation Cost (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={transportCost}
                  onChange={(e) => setTransportCost(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Storage Cost (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={storageCost}
                  onChange={(e) => setStorageCost(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Other Expenses (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={otherExpenses}
                  onChange={(e) => setOtherExpenses(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Comparison Storage (Days)
                </label>
                <input
                  type="number"
                  min={0}
                  value={storageDays}
                  onChange={(e) => setStorageDays(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Results & Chart */}
        <div className="lg:col-span-2 space-y-5">
          {loading && !result ? (
            <LoadingState message="Calculating net profit..." />
          ) : error ? (
            <ErrorState message={error} onRetry={calculate} />
          ) : result ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-stone-500">Gross Revenue</div>
                  <div className="mt-1 text-2xl font-semibold text-[#202820]">
                    {formatINR(result.gross_revenue)}
                  </div>
                  <div className="mt-1 text-xs text-stone-500">
                    {result.quantity_quintals} qtl × {formatINR(result.selling_price)}
                  </div>
                </div>

                <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-stone-500">Total Expenses</div>
                  <div className="mt-1 text-2xl font-semibold text-red-700">
                    {formatINR(result.total_expenses)}
                  </div>
                  <div className="mt-1 text-xs text-stone-500">
                    Transport + Storage + Other
                  </div>
                </div>

                <div className="rounded-lg border border-forest/40 bg-forest/5 p-4 shadow-sm">
                  <div className="text-xs font-medium text-forest">Net Profit</div>
                  <div className="mt-1 text-2xl font-semibold text-forest">
                    {formatINR(result.net_profit)}
                  </div>
                  <div className="mt-1 text-xs text-stone-600">
                    Margin: {result.profit_margin_pct.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-semibold text-[#202820] mb-1">
                  Multi-Mandi Selling Scenario Comparison ({result.crop})
                </h3>
                <p className="text-xs text-stone-500 mb-4">
                  Comparing your selected scenario ({result.mandi}) against other mandis using latest modal prices and standard transport/storage rates.
                </p>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.mandi_scenarios}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                      <XAxis dataKey="mandi_name" tick={{ fontSize: 11, fill: '#57534E' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#57534E' }} />
                      <Tooltip formatter={(val: number) => formatINR(val)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="gross_revenue" name="Gross Revenue" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="total_expenses" name="Total Expenses" fill="#D69E36" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="net_profit" name="Net Profit" fill="#14532D" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
