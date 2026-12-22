import React from 'react';

export default function SidebarItem({ icon, label, isActive, badge, isCollapsed, onClick, accentColor = '#7C5CFF', trailing }) {
  return (
    <button
      onClick={onClick}
      title={isCollapsed ? label : undefined}
      className="w-full flex items-center rounded-lg px-3 py-2 text-[11px] font-medium transition-all duration-150 group relative"
      style={isActive ? {
        background: `linear-gradient(to right, ${accentColor}26, transparent)`,
        borderLeft: `2px solid ${accentColor}`,
        color: accentColor
      } : {
        borderLeft: '2px solid transparent',
        color: ''
      }}
    >
      <span className="shrink-0 text-white/60 group-hover:text-white" style={isActive ? { color: accentColor } : {}}>
        {icon}
      </span>
      {!isCollapsed && (
        <span className={`ml-2.5 truncate flex-1 text-left leading-none ${isActive ? '' : 'text-white/60 group-hover:text-white'}`} style={isActive ? { color: accentColor } : {}}>
          {label}
        </span>
      )}
      {!isCollapsed && badge != null && badge !== 0 && (
        <span className="text-[9px] bg-white/[0.06] text-white/40 border border-white/[0.04] px-1.5 py-0.5 rounded font-bold shrink-0">
          {badge}
        </span>
      )}
      {!isCollapsed && trailing}
    </button>
  );
}
