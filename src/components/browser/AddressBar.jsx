import React, { useState, useEffect, useContext } from 'react';
import { Lock, Search, Sparkles, Mic, Bookmark, Check, ShieldAlert } from 'lucide-react';
import useTabs from '../../hooks/useTabs';
import { BrowserContext } from '../../context/BrowserContext';

export default function AddressBar() {
  const { activeTab, navigateActiveTab } = useTabs();
  const browser = useContext(BrowserContext);
  
  const [inputValue, setInputValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (activeTab) {
      setInputValue(activeTab.url === 'lumen://newtab' ? '' : activeTab.url);
    }
  }, [activeTab]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputValue.trim()) {
      navigateActiveTab(inputValue);
      e.target.querySelector('input')?.blur();
    }
  };

  const isHttps = activeTab?.url.startsWith('https://');
  const isLumenProtocol = activeTab?.url.startsWith('lumen://');
  const isBookmarked = browser?.bookmarks.some(b => b.url === activeTab?.url);

  const handleBookmarkToggle = () => {
    if (!activeTab || activeTab.url === 'lumen://newtab') return;
    
    if (isBookmarked) {
      const match = browser.bookmarks.find(b => b.url === activeTab.url);
      if (match) browser.removeBookmark(match.id);
    } else {
      browser.addBookmark({
        title: activeTab.title,
        url: activeTab.url,
        folder: 'General',
        rating: 5
      });
    }
  };

  return (
    <div className="flex-1 max-w-2xl px-1 relative select-none">
      <form onSubmit={handleSubmit} className="relative w-full">
        <div className={`w-full h-9 flex items-center rounded-lg px-3 transition-all duration-200 border ${
          isFocused 
            ? 'bg-black/35 border-[#4FD1C5]/40 shadow-[0_0_15px_rgba(79,209,197,0.1)]' 
            : 'bg-black/20 border-white/[0.06] hover:border-white/[0.12]'
        }`}>
          <div className="flex items-center gap-1.5 mr-2 shrink-0">
            {isLumenProtocol ? (
              <Sparkles size={13} className="text-[#4FD1C5]" />
            ) : isHttps ? (
              <Lock size={12} className="text-emerald-500/80" />
            ) : activeTab?.url ? (
              <ShieldAlert size={13} className="text-amber-500/80" />
            ) : (
              <Search size={13} className="text-white/40" />
            )}
          </div>

          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Search google or enter address"
            className="w-full bg-transparent text-xs font-normal text-white placeholder-white/30 focus:outline-none"
          />

          <div className="flex items-center gap-2 ml-2 text-white/50 shrink-0">
            {activeTab?.url && activeTab.url !== 'lumen://newtab' && (
              <button 
                type="button"
                onClick={() => browser?.setReaderModeActive(!browser.readerModeActive)}
                className={`hover:text-white transition-colors p-1 rounded-md ${browser?.readerModeActive ? 'text-[#4FD1C5] bg-[#4FD1C5]/10' : ''}`}
                title="Toggle Reader Mode"
              >
                <span className="text-[10px] font-bold leading-none font-sans px-0.5">Aa</span>
              </button>
            )}

            <button 
              type="button"
              onClick={() => browser?.setVoiceSearchActive(!browser.voiceSearchActive)}
              className={`hover:text-white transition-colors p-1 rounded-md ${browser?.voiceSearchActive ? 'text-[#4FD1C5] bg-[#4FD1C5]/10 animate-pulse' : ''}`}
              title="Voice Search"
            >
              <Mic size={13} />
            </button>

            {activeTab?.url && activeTab.url !== 'lumen://newtab' && (
              <button 
                type="button"
                onClick={handleBookmarkToggle}
                className={`hover:text-white transition-colors p-1 rounded-md ${isBookmarked ? 'text-[#4FD1C5]' : ''}`}
                title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
              >
                <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}