// FIX: Replaced placeholder content with the implementation for the Header component.
import React from 'react';
import { Page } from '../types';
import { useTranslation } from '../i18n';
import Profile from './Profile';

interface HeaderProps {
  currentPage: Page;
  navigate: (page: Page) => void;
}

const Header: React.FC<HeaderProps> = ({ currentPage, navigate }) => {
  const { t } = useTranslation();

  const navLinks: { page: Page; label: string }[] = [
    { page: 'dashboard', label: t('header.dashboard') },
    { page: 'forum', label: t('header.forum') },
    { page: 'marketplace', label: t('header.marketplace') },
    { page: 'market-watch', label: t('header.marketWatch') },
    { page: 'knowledge-hub', label: t('header.knowledgeHub') },
  ];

  return (
    <header className="bg-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-3">
          <div className="flex items-center cursor-pointer" onClick={() => navigate('dashboard')}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-green-600 mr-2" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            <h1 className="text-3xl font-extrabold text-green-700">{t('header.title')}</h1>
          </div>
          <nav className="hidden md:flex items-center space-x-2">
            {navLinks.map(({ page, label }) => (
              <button
                key={page}
                onClick={() => navigate(page)}
                className={`px-4 py-2 rounded-full text-base font-semibold transition-all duration-300 ${
                  currentPage === page ? 'bg-green-100 text-green-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center">
             <Profile />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;