export type PageId =
  | 'welcome'
  | 'dashboard'
  | 'tracker'
  | 'comparison'
  | 'advisor'
  | 'calculator'
  | 'history'
  | 'chat'
  | 'about';

export interface Crop {
  id: number;
  name: string;
  category: string;
  unit: string;
  perishability: string;
  default_storage_cost_per_day: number;
}

export interface Mandi {
  id: number;
  name: string;
  location: string;
  state: string;
  distance_km: number;
  transport_cost_per_quintal: number;
  storage_cost_per_quintal_day: number;
}

export interface PriceRecord {
  id: number;
  crop_name: string;
  category: string;
  mandi_name: string;
  location: string;
  state: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  date: string;
  unit: string;
  is_synthetic: number;
}

export interface HistoryPoint {
  date: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  ma_7: number;
  ma_30: number;
}

export interface HistorySummary {
  record_count: number;
  latest_price: number | null;
  ma_7: number | null;
  ma_30: number | null;
  highest_price: number | null;
  lowest_price: number | null;
  highest_modal?: number | null;
  lowest_modal?: number | null;
  change_7d_pct: number | null;
  change_30d_pct: number | null;
  change_period_pct: number | null;
  volatility_pct: number | null;
}

export interface PriceHistoryResponse {
  crop: string;
  mandi: string;
  latest_date: string;
  series: HistoryPoint[];
  summary: HistorySummary;
  market_comparison: Array<{
    mandi_name: string;
    location: string;
    min_price: number;
    max_price: number;
    modal_price: number;
  }>;
  is_demo_data: boolean;
}

export interface MarketComparisonItem {
  mandi_name: string;
  location: string;
  state: string;
  distance_km: number;
  crop_name: string;
  modal_price: number;
  min_price: number;
  max_price: number;
  quantity_quintals: number;
  storage_days: number;
  gross_revenue: number;
  transport_cost: number;
  storage_cost: number;
  net_expected_revenue: number;
  is_best_net_return: boolean;
}

export interface MarketComparisonResponse {
  crop: string;
  date: string;
  quantity_quintals: number;
  storage_days: number;
  comparisons: MarketComparisonItem[];
  best_net_mandi: string | null;
  highest_nominal_mandi: string | null;
  is_demo_data: boolean;
}

export interface AdvisorResponse {
  crop: string;
  mandi: string;
  perishability?: string;
  quantity_quintals: number;
  holding_days: number;
  recommendation: 'SELL NOW' | 'WAIT' | 'UNCERTAIN';
  confidence_level: 'High' | 'Moderate' | 'Low';
  reasons: string[];
  current_price: number;
  ma_7: number | null;
  ma_30: number | null;
  recent_direction: string;
  change_7d_pct: number;
  change_30d_pct: number;
  volatility_pct: number | null;
  estimated_cost_of_waiting: number;
  estimated_cost_of_waiting_per_quintal: number;
  transport_cost_total: number;
  estimated_gross_return_now: number;
  estimated_net_return: number;
  data_limitations: string[];
  is_demo_data: boolean;
}

export interface ProfitResponse {
  crop: string;
  mandi: string;
  quantity_quintals: number;
  selling_price: number;
  gross_revenue: number;
  transport_cost: number;
  storage_cost: number;
  other_expenses: number;
  total_expenses: number;
  net_profit: number;
  profit_margin_pct: number;
  mandi_scenarios: Array<{
    mandi_name: string;
    location: string;
    selling_price: number;
    gross_revenue: number;
    total_expenses: number;
    net_profit: number;
    is_selected: boolean;
  }>;
  is_demo_data: boolean;
}

export interface DashboardResponse {
  latest_date: string;
  is_demo_data: boolean;
  kpis: {
    total_crops: number;
    total_mandis: number;
    average_price: number;
    highest_price: number;
    highest_price_crop: string;
    highest_price_mandi: string;
  };
  crop_overview: Array<{
    crop_name: string;
    category: string;
    perishability: string;
    latest_modal_price: number;
    ma_7: number;
    ma_30: number;
    change_7d_pct: number;
    lowest_price: number;
    highest_price: number;
  }>;
  recent_prices: PriceRecord[];
  trend_chart: Array<Record<string, string | number | null>>;
  market_comparison_chart: Array<{
    mandi_name: string;
    avg_modal: number;
    transport_cost_per_quintal: number;
  }>;
  advisor_summaries: Array<{
    crop: string;
    mandi: string;
    recommendation: 'SELL NOW' | 'WAIT' | 'UNCERTAIN';
    confidence_level: string;
    current_price: number;
    change_7d_pct: number;
    primary_reason: string;
  }>;
}

export interface DemoScenario {
  id: string;
  label: string;
  description: string;
  crop: string;
  mandi: string;
  quantity_quintals: number;
  holding_days: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface ChatStatusResponse {
  configured: boolean;
  model: string;
}

export interface ChatResponse {
  reply: string;
  interaction_id: string;
  model: string;
}
