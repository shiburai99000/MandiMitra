import { useEffect, useState } from 'react';
import { api } from './services/api';
import type { Crop, Mandi, PageId } from './types';
import { Layout } from './components/Layout';
import { WelcomePage } from './pages/WelcomePage';
import { DashboardPage } from './pages/DashboardPage';
import { CropTrackerPage } from './pages/CropTrackerPage';
import { MandiComparisonPage } from './pages/MandiComparisonPage';
import { SellingAdvisorPage } from './pages/SellingAdvisorPage';
import { ProfitCalculatorPage } from './pages/ProfitCalculatorPage';
import { HistoricalAnalysisPage } from './pages/HistoricalAnalysisPage';
import { ChatPage } from './pages/ChatPage';
import { AboutPage } from './pages/AboutPage';

export function App() {
  const [activePage, setActivePage] = useState<PageId>('welcome');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [latestDate, setLatestDate] = useState('2026-12-03');

  useEffect(() => {
    Promise.all([api.getCrops(), api.getMandis(), api.getPrices({ limit: 1 })])
      .then(([cropRes, mandiRes, priceRes]) => {
        setCrops(cropRes.crops);
        setMandis(mandiRes.mandis);
        if (priceRes.latest_date) setLatestDate(priceRes.latest_date);
      })
      .catch(() => {
        // Individual pages handle API errors gracefully
      });
  }, []);

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      selectedLocation={selectedLocation}
      onLocationChange={setSelectedLocation}
      mandis={mandis}
      latestDate={latestDate}
    >
      {activePage === 'welcome' && (
        <WelcomePage
          onNavigate={setActivePage}
          cropCount={crops.length}
          mandiCount={mandis.length}
          latestDate={latestDate}
        />
      )}
      {activePage === 'dashboard' && (
        <DashboardPage selectedLocation={selectedLocation} onNavigate={setActivePage} />
      )}
      {activePage === 'tracker' && <CropTrackerPage crops={crops} mandis={mandis} />}
      {activePage === 'comparison' && <MandiComparisonPage crops={crops} />}
      {activePage === 'advisor' && <SellingAdvisorPage crops={crops} mandis={mandis} />}
      {activePage === 'calculator' && <ProfitCalculatorPage crops={crops} mandis={mandis} />}
      {activePage === 'history' && <HistoricalAnalysisPage crops={crops} mandis={mandis} />}
      {activePage === 'chat' && <ChatPage />}
      {activePage === 'about' && <AboutPage />}
    </Layout>
  );
}

export default App;
