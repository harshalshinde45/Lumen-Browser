import React from 'react';
import { motion } from 'framer-motion';
import { X, Loader2, Pin } from 'lucide-react';
import useTabs from '../../hooks/useTabs';

export default function Tab({ tab }) {
  const { activeTabId, selectTab, closeTab } = useTabs();
  const isActive = activeTabId === tab.id;

  const handleClose = (e) => {
    e.stopPropagation();
    closeTab(tab.id);
  };

  if (tab.isPinned) {
    return (
      <div
        onClick={() => selectTab(tab.id)}
        className={`relative p-2 rounded-lg cursor-default flex items-center justify-center transition-all duration-150 shrink-0 ${
          isActive 
            ? 'bg-white/[0.08] text-[#4FD1C5] border border-white/[0.08]' 
            : 'text-white/60 hover:bg-white/[0.04] hover:text-white border border-transparent'
        }`}
        title={`${tab.title} (${tab.url})`}
      >
        {tab.isLoading ? (
          <Loader2 size={14} className="animate-spin text-[#4FD1C5]" />
        ) : tab.favicon ? (
          <img src={tab.favicon} alt="" className="w-3.5 h-3.5 object-contain" />
        ) : (
          <Pin size={13} className="rotate-45" />
        )}

        {isActive && (
          <motion.div
            layoutId="activePinnedIndicator"
            className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-[#4FD1C5] rounded-full shadow-[0_0_8px_#4FD1C5]"
          />
        )}
      </div>
    );
  }

  return (
    <div
      onClick={() => selectTab(tab.id)}
      className={`group relative min-w-[120px] max-w-[180px] flex-1 px-3 py-1.5 rounded-lg flex items-center gap-2 cursor-default transition-all duration-150 border select-none ${
        isActive
          ? 'bg-white/[0.06] text-white border-white/[0.08] shadow-md'
          : 'text-white/55 hover:bg-white/[0.03] hover:text-white border-transparent'
      }`}
    >
      {tab.isLoading ? (
        <Loader2 size={13} className="animate-spin text-[#4FD1C5] shrink-0" />
      ) : tab.favicon ? (
        <img src={tab.favicon} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
      ) : (
        <div className="w-1.5 h-1.5 rounded-full bg-[#4FD1C5] shrink-0" />
      )}

      <span className="text-xs font-medium truncate flex-1 leading-none pr-1">
        {tab.title}
      </span>

      <button
        onClick={handleClose}
        className="p-0.5 rounded text-white/30 hover:bg-white/[0.08] hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-150 shrink-0"
      >
        <X size={11} />
      </button>

      {isActive && (
        <motion.div
          layoutId="activeTabOverlay"
          className="absolute inset-0 border border-white/[0.08] rounded-lg pointer-events-none"
          transition={{ type: 'spring', bounce: 0.15, duration: 0.3 }}
        />
      )}
    </div>
  );
}