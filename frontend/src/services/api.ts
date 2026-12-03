import type {
  AdvisorResponse,
  ChatResponse,
  ChatStatusResponse,
  Crop,
  DashboardResponse,
  DemoScenario,
  Mandi,
  MarketComparisonResponse,
  PriceHistoryResponse,
  PriceRecord,
  ProfitResponse,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: (location = 'All') =>
    request<DashboardResponse>(`/dashboard?location=${encodeURIComponent(location)}`),

  getCrops: () => request<{ crops: Crop[] }>('/crops'),

  getMandis: () => request<{ mandis: Mandi[] }>('/mandis'),

  getPrices: (params: {
    crop?: string;
    mandi?: string;
    date?: string;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.crop) qs.set('crop', params.crop);
    if (params.mandi) qs.set('mandi', params.mandi);
    if (params.date) qs.set('date', params.date);
    if (params.search) qs.set('search', params.search);
    if (params.sort_by) qs.set('sort_by', params.sort_by);
    if (params.sort_order) qs.set('sort_order', params.sort_order);
    if (params.limit) qs.set('limit', String(params.limit));
    return request<{
      prices: PriceRecord[];
      count: number;
      latest_date: string;
      available_dates: string[];
      is_demo_data: boolean;
    }>(`/prices?${qs.toString()}`);
  },

  getPriceHistory: (crop: string, mandi = 'All', days = 45) =>
    request<PriceHistoryResponse>(
      `/prices/history?crop=${encodeURIComponent(crop)}&mandi=${encodeURIComponent(mandi)}&days=${days}`
    ),

  compareMarkets: (crop: string, quantity = 10, storageDays = 2) =>
    request<MarketComparisonResponse>(
      `/markets/compare?crop=${encodeURIComponent(crop)}&quantity=${quantity}&storage_days=${storageDays}`
    ),

  getAdvisorRecommendation: (payload: {
    crop: string;
    mandi: string;
    quantity_quintals: number;
    holding_days: number;
    storage_cost_per_day?: number;
    transport_cost_per_quintal?: number;
  }) =>
    request<AdvisorResponse>('/advisor/recommend', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  calculateProfit: (payload: {
    crop: string;
    mandi: string;
    quantity_quintals: number;
    selling_price: number;
    transport_cost: number;
    storage_cost: number;
    other_expenses: number;
    storage_days: number;
  }) =>
    request<ProfitResponse>('/profit/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getScenarios: () =>
    request<{ is_demo_data: boolean; scenarios: DemoScenario[] }>('/scenarios'),

  getChatStatus: () => request<ChatStatusResponse>('/chat/status'),

  sendChatMessage: (payload: {
    message: string;
    previous_interaction_id?: string | null;
    api_key?: string;
  }) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (payload.api_key) {
      headers['X-Gemini-Api-Key'] = payload.api_key;
    }
    return request<ChatResponse>('/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: payload.message,
        previous_interaction_id: payload.previous_interaction_id ?? null,
      }),
    });
  },
};
