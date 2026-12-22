import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function SidebarFooter({ isCollapsed, onToggleCollapse }) {
  return (
    <div className="px-3 py-2 border-t border-[var(--border-color)] shrink-0">
      <button
        onClick={onToggleCollapse}
        title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        className="w-full flex items-center justify-center p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </div>
  );
}
