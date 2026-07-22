import React, { useState, useEffect, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bookmark, History, Palette, Users, Globe, Eye } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function SearchBar() {
  const browser = useContext(BrowserContext);
  const { tabs, selectTab, navigateActiveTab } = useTabs();
  
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (browser?.isCommandBarOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [browser?.isCommandBarOpen]);

  if (!browser?.isCommandBarOpen) return null;

  const searchItems = [];

  tabs.forEach(tab => {
    searchItems.push({
      id: `tab-${tab.id}`,
      type: 'tab',
      title: tab.title,
      subtitle: tab.url,
      icon: Eye,
      action: () => {
        selectTab(tab.id);
        browser.setIsCommandBarOpen(false);
      }
    });
  });

  browser.bookmarks.forEach(bm => {
    searchItems.push({
      id: `bookmark-${bm.id}`,
      type: 'bookmark',
      title: bm.title,
      subtitle: bm.url,
      icon: Bookmark,
      action: () => {
        navigateActiveTab(bm.url);
        browser.setIsCommandBarOpen(false);
      }
    });
  });

  browser.history.slice(0, 15).forEach(hist => {
    searchItems.push({
      id: `history-${hist.id}`,
      type: 'history',
      title: hist.title,
      subtitle: hist.url,
      icon: History,
      action: () => {
        navigateActiveTab(hist.url);
        browser.setIsCommandBarOpen(false);
      }
    });
  });

  browser.profiles.forEach(prof => {
    searchItems.push({
      id: `profile-${prof.id}`,
      type: 'profile',
      title: `Switch to ${prof.name}`,
      subtitle: `${prof.tabsOpened} tabs active`,
      icon: Users,
      action: () => {
        browser.changeProfile(prof.id);
        browser.setIsCommandBarOpen(false);
      }
    });
  });

  browser.themes.forEach(theme => {
    searchItems.push({
      id: `theme-${theme.id}`,
      type: 'theme',
      title: `Apply Theme: ${theme.name}`,
      subtitle: theme.description,
      icon: Palette,
      action: () => {
        browser.setTheme(theme.id);
        browser.setIsCommandBarOpen(false);
      }
    });
  });

  const filteredItems = searchItems.filter(item => 
    item.title.toLowerCase().includes(query.toLowerCase()) || 
    item.subtitle.toLowerCase().includes(query.toLowerCase()) ||
    item.type.toLowerCase().includes(query.toLowerCase())
  );

  if (filteredItems.length === 0 && query.trim() !== '') {
    filteredItems.push({
      id: 'search-google',
      type: 'search',
      title: `Search Google for "${query}"`,
      subtitle: 'Open web results',
      icon: Globe,
      action: () => {
        navigateActiveTab(query);
        browser.setIsCommandBarOpen(false);
      }
    });
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      browser.setIsCommandBarOpen(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-24 px-4 select-none">
        <div className="absolute inset-0" onClick={() => browser.setIsCommandBarOpen(false)} />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: -10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-xl bg-[#11151D]/90 border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden backdrop-blur-2xl"
        >
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]">
            <Search size={18} className="text-white/40" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search tabs, history, settings, or type URL..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              className="w-full bg-transparent text-sm text-white placeholder-white/30 focus:outline-none"
            />
            <div className="text-[10px] bg-white/[0.06] text-white/40 px-1.5 py-0.5 rounded border border-white/[0.04]">ESC</div>
          </div>

          <div className="max-h-[340px] overflow-y-auto p-1.5 custom-scrollbar">
            {filteredItems.length === 0 ? (
              <div className="text-center py-8 text-xs text-white/30">No results found for "{query}"</div>
            ) : (
              filteredItems.map((item, idx) => {
                const isSelected = selectedIndex === idx;
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={item.action}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3.5 transition-colors cursor-default ${
                      isSelected ? 'bg-white/[0.06] text-white' : 'text-white/70'
                    }`}
                  >
                    <div className={`p-1.5 rounded-md ${
                      isSelected ? 'bg-[#4FD1C5]/10 text-[#4FD1C5]' : 'bg-white/[0.04] text-white/50'
                    }`}>
                      <IconComponent size={14} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-white truncate">{item.title}</div>
                      <div className="text-[10px] text-white/40 truncate mt-0.5">{item.subtitle}</div>
                    </div>

                    <div className="text-[10px] uppercase tracking-wider text-white/30 font-semibold px-2 py-0.5 bg-white/[0.02] border border-white/[0.04] rounded-md shrink-0">
                      {item.type}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-4 py-2 bg-white/[0.01] border-t border-white/[0.04] text-[10px] text-white/30 flex items-center justify-between">
            <span>Use ↑↓ keys to select, Enter to confirm</span>
            <span>Shortcut: Cmd+K</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}