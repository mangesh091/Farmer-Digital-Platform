// FIX: Replaced placeholder content with a standard React entry point.
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LanguageProvider } from './i18n';
import { UserProvider } from './auth';
import { MarketplaceProvider } from './marketplaceManager';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <LanguageProvider>
      <UserProvider>
        <MarketplaceProvider>
          <App />
        </MarketplaceProvider>
      </UserProvider>
    </LanguageProvider>
  </React.StrictMode>
);
