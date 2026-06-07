import React, { useState, useCallback } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Dashboard from './components/Dashboard';
import Forum from './components/Forum';
import Marketplace from './components/Marketplace';
import MarketWatch from './components/MarketWatch';
import KnowledgeHub from './components/KnowledgeHub';
import { Page } from './types';
import { useTranslation } from './i18n';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const { language } = useTranslation(); // Rerender app on language change

  const navigate = useCallback((page: Page) => {
    setCurrentPage(page);
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard navigate={navigate} />;
      case 'forum':
        return <Forum />;
      case 'marketplace':
        return <Marketplace />;
      case 'market-watch':
        return <MarketWatch />;
      case 'knowledge-hub':
        return <KnowledgeHub />;
      default:
        return <Dashboard navigate={navigate} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-['Poppins',_sans-serif]" key={language}>
      <Header currentPage={currentPage} navigate={navigate} />
      <main className="flex-grow container mx-auto px-4 py-8">
        {renderPage()}
      </main>
      <Footer />
    </div>
  );
};

export default App;