import React, { useContext } from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';

import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';

import App from './App.jsx';
import './index.css';

import ErrorBoundary from './components/ui/ErrorBoundary';
import { BrowserProvider, BrowserContext } from './context/BrowserContext';
import { TabsProvider } from './context/TabsContext';

function AppShell() {
  const { settings, addHistoryEntry } = useContext(BrowserContext);
  return (
    <MotionConfig reducedMotion={settings.animationsEnabled ? 'user' : 'always'}>
      <TabsProvider settings={settings} onHistoryVisit={addHistoryEntry}>
        <ErrorBoundary name="Lumen Browser">
          <App />
        </ErrorBoundary>
      </TabsProvider>
    </MotionConfig>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserProvider>
      <AppShell />
    </BrowserProvider>
  </React.StrictMode>
);
