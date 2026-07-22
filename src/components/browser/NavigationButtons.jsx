import React from 'react';
import { ArrowLeft, ArrowRight, RotateCw, Home, Loader2 } from 'lucide-react';
import useTabs from '../../hooks/useTabs';

export default function NavigationButtons() {
  const { activeTab, refreshTab, navigateActiveTab } = useTabs();

  const handleHomeClick = () => {
    navigateActiveTab('lumen://newtab');
  };

  return (
    <div className="flex items-center gap-1.5 px-2 select-none shrink-0">
      <button 
        disabled
        className="p-1.5 rounded-md text-white/30 hover:bg-white/[0.04] hover:text-white/50 transition-all duration-150 cursor-default active:scale-95 disabled:hover:bg-transparent disabled:hover:text-white/30 disabled:opacity-50"
      >
        <ArrowLeft size={15} />
      </button>

      <button 
        disabled
        className="p-1.5 rounded-md text-white/30 hover:bg-white/[0.04] hover:text-white/50 transition-all duration-150 cursor-default active:scale-95 disabled:hover:bg-transparent disabled:hover:text-white/30 disabled:opacity-50"
      >
        <ArrowRight size={15} />
      </button>

      <button 
        onClick={() => refreshTab(activeTab?.id)}
        className={`p-1.5 rounded-md text-white/60 hover:bg-white/[0.04] hover:text-white transition-all duration-150 cursor-default active:scale-95 ${
          activeTab?.isLoading ? 'text-[#4FD1C5]' : ''
        }`}
      >
        {activeTab?.isLoading ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <RotateCw size={15} />
        )}
      </button>

      <button 
        onClick={handleHomeClick}
        className="p-1.5 rounded-md text-white/60 hover:bg-white/[0.04] hover:text-white transition-all duration-150 cursor-default active:scale-95"
      >
        <Home size={15} />
      </button>
    </div>
  );
}