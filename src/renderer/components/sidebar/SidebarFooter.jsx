import React from 'react';
import { ChevronLeft, ChevronRight, PanelTop, PanelLeft } from 'lucide-react';

export default function SidebarFooter({
  isCollapsed,
  onToggleCollapse,
  verticalTabs,
  onToggleVerticalTabs,
}) {
  return (
    <div className="px-2 py-2 border-t border-[var(--border-color)] shrink-0 flex items-center justify-between gap-1">
      {!isCollapsed && onToggleVerticalTabs && (
        <button
          type="button"
          onClick={onToggleVerticalTabs}
          aria-label={verticalTabs ? 'Switch to Horizontal Tabs' : 'Switch to Vertical Tabs'}
          aria-pressed={Boolean(verticalTabs)}
          title={verticalTabs ? 'Switch to Horizontal Tabs' : 'Switch to Vertical Tabs'}
          className="flex-1 h-7 px-2 flex items-center gap-2 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          {verticalTabs ? <PanelTop size={13} /> : <PanelLeft size={13} />}
          <span className="truncate">{verticalTabs ? 'Horizontal Tabs' : 'Vertical Tabs'}</span>
        </button>
      )}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        title={isCollapsed ? 'Expand Sidebar (Cmd/Ctrl+B)' : 'Collapse Sidebar (Cmd/Ctrl+B)'}
        className={`${isCollapsed ? 'w-full' : 'w-7'} h-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0`}
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </div>
  );
}
