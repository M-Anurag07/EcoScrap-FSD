import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { DomTranslator } from './i18n/DomTranslator';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Sidebar } from './components/Sidebar';
import { FloatingAIAssistant } from './components/FloatingAIAssistant';
import { EcoScrapIntro } from './components/EcoScrapIntro';
import { LanguageGateModal } from './components/LanguageGateModal';
import { TutorialMascot } from './components/TutorialMascot';
import { api } from './services/api';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CollectorDashboard } from './pages/collector/CollectorDashboard';
import { CreateLotPage } from './pages/collector/CreateLotPage';
import { LotsListPage } from './pages/collector/LotsListPage';
import { MatchingPage } from './pages/collector/MatchingPage';
import { RecyclerDashboard } from './pages/recycler/RecyclerDashboard';
import { RecyclerRatesPage } from './pages/recycler/RecyclerRatesPage';
import { HandoversPage } from './pages/recycler/HandoversPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { PriceBoardPage } from './pages/PriceBoardPage';
import { SafetyPage } from './pages/SafetyPage';
import { TransactionsPage } from './pages/TransactionsPage';

const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { theme } = useLanguage();
  return (
    <div className="flex flex-1 min-h-[calc(100vh-4rem)]">
      {user && <Sidebar />}
      <main
        className={`flex-1 overflow-x-hidden transition-colors ${
          theme === 'dark' ? 'bg-[#090E17]' : 'bg-[#F4F7FB]'
        }`}
      >
        {children}
      </main>
    </div>
  );
};

const AppContent: React.FC = () => {
  const location = useLocation();
  const { theme } = useLanguage();
  const isLanding = location.pathname === '/';
  // Always true on initial load / browser refresh so the intro plays every time you refresh
  const [showIntro, setShowIntro] = useState<boolean>(true);

  useEffect(() => {
    api.wakeServer();
  }, []);

  const handleIntroComplete = () => {
    setShowIntro(false);
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        theme === 'dark'
          ? 'bg-[#090E17] text-slate-100'
          : 'bg-[#F4F7FB] text-slate-900'
      }`}
    >
      {showIntro && <EcoScrapIntro onComplete={handleIntroComplete} />}
      {!showIntro && <LanguageGateModal />}
      <DomTranslator />
      <TutorialMascot />

      <Navbar />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/prices" element={<DashboardLayout><PriceBoardPage /></DashboardLayout>} />
        <Route path="/safety" element={<DashboardLayout><SafetyPage /></DashboardLayout>} />

        <Route path="/collector" element={<DashboardLayout><CollectorDashboard /></DashboardLayout>} />
        <Route path="/create-lot" element={<DashboardLayout><CreateLotPage /></DashboardLayout>} />
        <Route path="/lots" element={<DashboardLayout><LotsListPage /></DashboardLayout>} />
        <Route path="/matching" element={<DashboardLayout><MatchingPage /></DashboardLayout>} />

        <Route path="/recycler" element={<DashboardLayout><RecyclerDashboard /></DashboardLayout>} />
        <Route path="/recycler/rates" element={<DashboardLayout><RecyclerRatesPage /></DashboardLayout>} />
        <Route path="/recycler/handovers" element={<DashboardLayout><HandoversPage /></DashboardLayout>} />

        <Route path="/admin" element={<DashboardLayout><AdminDashboard /></DashboardLayout>} />
        <Route path="/transactions" element={<DashboardLayout><TransactionsPage /></DashboardLayout>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <FloatingAIAssistant />
      {isLanding && <Footer />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
};

export default App;