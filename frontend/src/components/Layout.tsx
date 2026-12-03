import { useState } from 'react';
import {
  BarChart3,
  Calculator,
  Calendar,
  Compass,
  Home,
  Info,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  Scale,
  Sprout,
  TrendingUp,
  X,
} from 'lucide-react';
import type { Mandi, PageId } from '../types';
import { ChatWidget } from './ChatWidget';
import { DemoBanner } from './DemoBanner';

interface LayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  selectedLocation: string;
  onLocationChange: (loc: string) => void;
  mandis: Mandi[];
  latestDate: string;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'welcome', label: 'Welcome', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tracker', label: 'Crop Price Tracker', icon: Sprout },
  { id: 'comparison', label: 'Mandi Comparison', icon: Scale },
  { id: 'advisor', label: 'Selling Advisor', icon: Compass },
  { id: 'calculator', label: 'Profit Calculator', icon: Calculator },
  { id: 'history', label: 'Historical Analysis', icon: TrendingUp },
  { id: 'chat', label: 'AI Assistant', icon: MessageSquare },
  { id: 'about', label: 'About Platform', icon: Info },
];

export function Layout({
  activePage,
  onNavigate,
  selectedLocation,
  onLocationChange,
  mandis,
  latestDate,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const uniqueLocations = Array.from(new Set(mandis.map((m) => m.location)));

  const handleNav = (id: PageId) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAF7] text-[#202820] flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-stone-200 bg-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-forest text-white">
              <BarChart3 className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight text-forest">MandiMitra</div>
              <div className="text-[11px] font-medium text-stone-500">Market Intelligence</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-stone-500 hover:bg-stone-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-forest text-white'
                    : 'text-[#202820] hover:bg-stone-100'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-stone-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-stone-200 p-4 text-xs text-stone-500 space-y-1.5">
          <div>All prices in ₹ per quintal (100 kg).</div>
          <div className="pt-1">
            <DemoBanner compact />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-stone-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base sm:text-lg font-semibold text-[#202820]">
                  MandiMitra — Smart Mandi Price Tracker &amp; Selling Advisor
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-[#F8FAF7] px-2.5 py-1.5">
                <MapPin className="h-3.5 w-3.5 text-agri" />
                <label htmlFor="header-location" className="sr-only">
                  Selected Location
                </label>
                <select
                  id="header-location"
                  value={selectedLocation}
                  onChange={(e) => onLocationChange(e.target.value)}
                  className="bg-transparent font-medium text-[#202820] focus:outline-none"
                >
                  <option value="All">All Locations</option>
                  {uniqueLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-[#F8FAF7] px-2.5 py-1.5 text-stone-700">
                <Calendar className="h-3.5 w-3.5 text-forest" />
                <span className="font-medium">{latestDate || '2026-12-03'}</span>
              </div>

              <DemoBanner compact />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>

      {activePage !== 'chat' && <ChatWidget />}
    </div>
  );
}
