import React, { useContext } from 'react';
import { Download } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import GlassCard from '../ui/GlassCard';

export default function DownloadsWidget() {
  const browser = useContext(BrowserContext);
  const activeDownloads = browser?.downloads?.filter(d => d.status === 'active') || [];
  
  return (
    <GlassCard className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest">Active Downloads</h4>
        <div className="relative">
          <Download size={14} className="text-white/40" />
          {activeDownloads.length > 0 && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#4FD1C5] animate-pulse" />
          )}
        </div>
      </div>
      
      <div className="space-y-3 flex-1">
        {activeDownloads.length > 0 ? (
          activeDownloads.slice(0, 2).map(dl => (
            <div key={dl.id} className="bg-black/20 rounded p-2.5 border border-white/[0.03]">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="font-medium text-white truncate max-w-[120px]">{dl.filename}</span>
                <span className="text-white/40 shrink-0 font-mono text-[9px]">{dl.size}</span>
              </div>
              <div className="h-1 rounded-full bg-white/[0.04] overflow-hidden w-full relative mb-1.5">
                <div 
                  className="h-full bg-[#4FD1C5] transition-all duration-300" 
                  style={{ width: `${dl.progress}%` }} 
                />
              </div>
              <div className="flex items-center justify-between text-[9px] text-white/40">
                <span>{dl.progress}%</span>
                <span>{dl.speed}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="h-full flex items-center justify-center text-[10px] text-white/30 italic">
            No active downloads
          </div>
        )}
      </div>
    </GlassCard>
  );
}