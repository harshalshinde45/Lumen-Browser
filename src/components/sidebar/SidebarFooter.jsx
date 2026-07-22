import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function SidebarFooter({ isCollapsed, onToggleCollapse }) {
  return (
    <div className="mt-auto">
      <button
        onClick={onToggleCollapse}
        className="w-full flex items-center rounded-md px-3 py-2 text-xs text-white/40 hover:text-white hover:bg-white/[0.03] cursor-default transition-colors duration-150"
      >
        {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        {!isCollapsed && <span className="ml-2 text-left leading-none">Collapse Sidebar</span>}
      </button>
    </div>
  );
}
