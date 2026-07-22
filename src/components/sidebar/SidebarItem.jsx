import React from 'react';
import { motion } from 'framer-motion';

export default function SidebarItem({ icon, label, isActive, badge, isCollapsed, onClick }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className={`w-full flex items-center rounded-md px-3 py-2 text-xs font-medium cursor-default transition-all duration-150 ${
        isActive
          ? 'bg-[#4FD1C5]/10 text-[#4FD1C5]'
          : 'text-white/60 hover:bg-white/[0.03] hover:text-white'
      }`}
      title={isCollapsed ? label : undefined}
    >
      <span className="shrink-0">{icon}</span>
      {!isCollapsed && (
        <span className="ml-2.5 truncate flex-1 text-left leading-none">{label}</span>
      )}
      {!isCollapsed && badge != null && (
        <span className="text-[9px] bg-white/[0.06] text-white/40 border border-white/[0.04] px-1.5 py-0.5 rounded font-bold shrink-0">
          {badge}
        </span>
      )}
    </motion.button>
  );
}
