import React, { useContext } from 'react';
import { Wifi, Cpu, Sparkles } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function StatusBar() {
  const browser = useContext(BrowserContext);
  const { activeTab } = useTabs();

  return (
    <div className="h-6 bg-black/25 border-t border-white/[0.04] px-4 flex items-center justify-between text-[10px] text-white/40 select-none w-full shrink-0">
      <div className="flex items-center gap-2 truncate max-w-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <span className="truncate leading-none">
          {activeTab?.isLoading 
            ? `Loading ${activeTab.url}...` 
            : activeTab?.url === 'lumen://newtab' 
              ? 'Lumen browser ready' 
              : activeTab?.url
          }
        </span>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="flex items-center gap-1">
          <span className="text-[9px]">{browser?.activeProfile?.avatar}</span>
          <span className="leading-none text-white/50">{browser?.activeProfile?.name}</span>
        </div>

        <div className="flex items-center gap-1.5 border-l border-white/[0.06] pl-4">
          <Cpu size={10} className="text-white/40" />
          <span className="leading-none">Optimal</span>
        </div>

        <div className="flex items-center gap-1.5 border-l border-white/[0.06] pl-4">
          <Wifi size={10} className="text-white/40" />
          <span className="leading-none">Online</span>
        </div>

        <div 
          onClick={() => browser?.setIsAIPanelOpen(!browser.isAIPanelOpen)}
          className={`flex items-center gap-1 cursor-default hover:text-white transition-colors duration-150 border-l border-white/[0.06] pl-4 ${
            browser?.isAIPanelOpen ? 'text-[#4FD1C5]' : ''
          }`}
          title="Toggle AI Sidecar Panel"
        >
          <Sparkles size={9} />
          <span className="leading-none">Lumen AI</span>
        </div>
      </div>
    </div>
  );
}