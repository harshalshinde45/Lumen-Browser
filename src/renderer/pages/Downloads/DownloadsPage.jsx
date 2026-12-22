import React, { useContext } from 'react';
import { Download, X } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function DownloadsPage() {
  const { downloads, removeDownload, settings } = useContext(BrowserContext);

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 shrink-0">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Download size={20} style={{ color: settings.accentColor }} />
          Downloads Queue
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Active and finished files</p>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3">
        {downloads.length === 0 ? (
          <div className="text-center py-12 text-xs text-[var(--text-muted)] italic">No downloads history</div>
        ) : (
          downloads.map(dl => (
            <div key={dl.id} className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col gap-2 shadow-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)] truncate max-w-sm">{dl.filename}</span>
                <span className="text-[var(--text-muted)] shrink-0 font-mono">{dl.size}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--border-color)] overflow-hidden w-full relative">
                <div 
                  className="h-full transition-all duration-300" 
                  style={{ width: `${dl.progress}%`, backgroundColor: dl.status === 'active' ? settings.accentColor : 'var(--text-muted)' }} 
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span className="capitalize">{dl.status} • {dl.progress}%</span>
                <div className="flex items-center gap-2">
                  {dl.status === 'active' && <span>{dl.speed}</span>}
                  <button onClick={() => removeDownload(dl.id)} className="text-[var(--text-muted)] hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors">
                    <X size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
