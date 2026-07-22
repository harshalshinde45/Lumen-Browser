import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

import { BrowserProvider } from './context/BrowserContext';
import { TabsProvider } from './context/TabsContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserProvider>
      <TabsProvider>
        <App />
      </TabsProvider>
    </BrowserProvider>
  </React.StrictMode>
);