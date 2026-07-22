import React, { useContext, useState, useRef, useEffect } from 'react';
import { Download, Puzzle, Share2, MoreHorizontal, Sparkles, Check } from 'lucide-react';
import NavigationButtons from './NavigationButtons';
import AddressBar from './AddressBar';
import { BrowserContext } from '../../context/BrowserContext';

export default function Toolbar() {
  const browser = useContext(BrowserContext);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleShareClick = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleToggleSidebarView = (viewId) => {
    if (browser) {
      browser.setActiveSidebarId(viewId);
    }
  };

  const handleToggleAI = () => {
    if (browser) {
      browser.setIsAIPanelOpen(!browser.isAIPanelOpen);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 bg-black/15 border-b border-white/[0.04] select-none w-full shrink-0">
      <NavigationButtons />

      <AddressBar />

      <div className="flex items-center gap-1 text-white/60 shrink-0 relative">
        <button
          onClick={handleToggleAI}
          className={`p-2 rounded-lg hover:bg-white/[0.04] hover:text-white transition-all duration-150 active:scale-95 cursor-default ${
            browser?.isAIPanelOpen ? 'text-[#4FD1C5] bg-[#4FD1C5]/10' : ''
          }`}
          title="Toggle AI Panel"
        >
          <Sparkles size={15} />
        </button>

        <button
          onClick={() => handleToggleSidebarView('extensions')}
          className={`p-2 rounded-lg hover:bg-white/[0.04] hover:text-white transition-all duration-150 active:scale-95 cursor-default ${
            browser?.activeSidebarId === 'extensions' ? 'text-[#4FD1C5] bg-[#4FD1C5]/10' : ''
          }`}
          title="Extensions"
        >
          <Puzzle size={15} />
        </button>

        <button
          onClick={() => handleToggleSidebarView('downloads')}
          className={`p-2 rounded-lg hover:bg-white/[0.04] hover:text-white transition-all duration-150 active:scale-95 cursor-default relative ${
            browser?.activeSidebarId === 'downloads' ? 'text-[#4FD1C5] bg-[#4FD1C5]/10' : ''
          }`}
          title="Downloads"
        >
          <Download size={15} />
          {browser?.downloads.some(d => d.status === 'active') && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#4FD1C5] animate-ping" />
          )}
        </button>

        <button
          onClick={handleShareClick}
          className={`p-2 rounded-lg hover:bg-white/[0.04] hover:text-white transition-all duration-150 active:scale-95 cursor-default ${
            copiedUrl ? 'text-emerald-500' : ''
          }`}
          title="Copy Page URL"
        >
          {copiedUrl ? <Check size={15} /> : <Share2 size={15} />}
        </button>

        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setShowProfileDropdown(prev => !prev)}
            className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.1] hover:border-white/[0.2] flex items-center justify-center text-xs font-semibold text-white transition-all duration-150 active:scale-95 ml-1 select-none cursor-default"
            title="User Profile"
          >
            {browser?.activeProfile?.avatar || '👤'}
          </button>

          {showProfileDropdown && (
            <div className="absolute top-full right-0 mt-1.5 w-48 rounded-lg glass-dropdown p-1 border border-white/[0.08] shadow-2xl z-50">
              <div className="px-2.5 py-1.5 border-b border-white/[0.04] text-[10px] text-white/40 tracking-wider font-semibold uppercase">
                Active Profiles
              </div>
              <div className="py-1">
                {browser?.profiles.map(p => (
                  <button
                    key={p.id}
                    onClick={() => {
                      browser.changeProfile(p.id);
                      setShowProfileDropdown(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 text-xs font-medium rounded-md hover:bg-white/[0.04] transition-colors flex items-center justify-between cursor-default ${
                      p.isActive ? 'text-[#4FD1C5]' : 'text-white/80'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{p.avatar}</span>
                      <span>{p.name}</span>
                    </span>
                    {p.isActive && <Check size={12} className="text-[#4FD1C5]" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => handleToggleSidebarView('settings')}
          className="p-2 rounded-lg hover:bg-white/[0.04] hover:text-white transition-all duration-150 active:scale-95 cursor-default"
          title="More Options"
        >
          <MoreHorizontal size={15} />
        </button>
      </div>
    </div>
  );
}