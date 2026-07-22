import React, { createContext, useState } from 'react';

export const TabsContext = createContext(null);

const DEFAULT_TABS = [
  {
    id: 'tab-1',
    title: 'Lumen Design System',
    url: 'https://figma.com/file/lumen-design-system',
    favicon: 'https://www.figma.com/images/favicon/favicon.ico',
    isPinned: true,
    isLoading: false
  },
  {
    id: 'tab-2',
    title: 'GitHub - google/antigravity',
    url: 'https://github.com/google/antigravity',
    favicon: 'https://github.githubassets.com/favicons/favicon.svg',
    isPinned: true,
    isLoading: false
  },
  {
    id: 'tab-3',
    title: 'New Tab',
    url: 'lumen://newtab',
    favicon: '',
    isPinned: false,
    isLoading: false
  },
  {
    id: 'tab-4',
    title: 'Tailwind CSS Documentation',
    url: 'https://tailwindcss.com/docs',
    favicon: 'https://tailwindcss.com/favicons/favicon-32x32.png?v=3',
    isPinned: false,
    isLoading: false
  }
];

export function TabsProvider({ children }) {
  const [tabs, setTabs] = useState(DEFAULT_TABS);
  const [activeTabId, setActiveTabId] = useState('tab-3');

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];

  const selectTab = (id) => {
    if (tabs.some(t => t.id === id)) {
      setActiveTabId(id);
    }
  };

  const openTab = (url = 'lumen://newtab', title = 'New Tab', isPinned = false) => {
    const newId = `tab-${Date.now()}`;
    const newTab = {
      id: newId,
      title: title || 'New Tab',
      url,
      favicon: url.startsWith('http') ? `https://www.google.com/s2/favicons?sz=64&domain=${new URL(url).hostname}` : '',
      isPinned,
      isLoading: false
    };

    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newId);
    return newId;
  };

  const closeTab = (id) => {
    if (tabs.length === 1) {
      updateTab(tabs[0].id, {
        title: 'New Tab',
        url: 'lumen://newtab',
        favicon: '',
        isPinned: false
      });
      return;
    }

    const tabIndex = tabs.findIndex(t => t.id === id);
    const updatedTabs = tabs.filter(t => t.id !== id);
    setTabs(updatedTabs);

    if (activeTabId === id) {
      const fallbackIndex = Math.max(0, tabIndex - 1);
      const fallbackTab = updatedTabs[fallbackIndex] || updatedTabs[0];
      if (fallbackTab) {
        setActiveTabId(fallbackTab.id);
      }
    }
  };

  const updateTab = (id, updates) => {
    setTabs(prev => prev.map(tab => {
      if (tab.id === id) {
        let finalUpdates = { ...updates };
        if (updates.url && updates.url !== tab.url) {
          if (updates.url.startsWith('http')) {
            try {
              const hostname = new URL(updates.url).hostname;
              finalUpdates.favicon = `https://www.google.com/s2/favicons?sz=64&domain=${hostname}`;
            } catch (e) {
              finalUpdates.favicon = '';
            }
          } else {
            finalUpdates.favicon = '';
          }
        }
        return { ...tab, ...finalUpdates };
      }
      return tab;
    }));
  };

  const togglePinTab = (id) => {
    setTabs(prev => prev.map(tab => {
      if (tab.id === id) {
        return { ...tab, isPinned: !tab.isPinned };
      }
      return tab;
    }));
  };

  const refreshTab = (id) => {
    updateTab(id, { isLoading: true });
    setTimeout(() => {
      updateTab(id, { isLoading: false });
    }, 800 * Math.random() + 300);
  };

  const navigateActiveTab = (url) => {
    if (!activeTabId) return;
    
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://') && !formattedUrl.startsWith('lumen://')) {
      if (formattedUrl.includes('.') && !formattedUrl.includes(' ')) {
        formattedUrl = `https://${formattedUrl}`;
      } else {
        formattedUrl = `https://www.google.com/search?q=${encodeURIComponent(formattedUrl)}`;
      }
    }

    let parsedTitle = formattedUrl;
    try {
      if (formattedUrl.startsWith('lumen://')) {
        parsedTitle = formattedUrl.replace('lumen://', '');
        parsedTitle = parsedTitle.charAt(0).toUpperCase() + parsedTitle.slice(1);
      } else {
        const urlObj = new URL(formattedUrl);
        parsedTitle = urlObj.hostname.replace('www.', '');
      }
    } catch(e) {}

    updateTab(activeTabId, {
      url: formattedUrl,
      title: parsedTitle,
      isLoading: true
    });

    setTimeout(() => {
      updateTab(activeTabId, { isLoading: false });
    }, 1200);
  };

  return (
    <TabsContext.Provider value={{
      tabs,
      activeTab,
      activeTabId,
      selectTab,
      openTab,
      closeTab,
      updateTab,
      togglePinTab,
      refreshTab,
      navigateActiveTab
    }}>
      {children}
    </TabsContext.Provider>
  );
}