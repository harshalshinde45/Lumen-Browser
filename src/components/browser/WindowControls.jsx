import React from 'react';

export default function WindowControls() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3 shrink-0 select-none">
      <button className="w-3 h-3 rounded-full bg-white/[0.06] hover:bg-[#FF5F56] border border-white/[0.04] transition-colors duration-150 flex items-center justify-center group relative">
        <span className="w-1 h-1 rounded-full bg-transparent group-hover:bg-[#4C0002] transition-colors duration-150" />
      </button>
      <button className="w-3 h-3 rounded-full bg-white/[0.06] hover:bg-[#FFBD2E] border border-white/[0.04] transition-colors duration-150 flex items-center justify-center group relative">
        <span className="w-1 h-1 rounded-full bg-transparent group-hover:bg-[#5C3E00] transition-colors duration-150" />
      </button>
      <button className="w-3 h-3 rounded-full bg-white/[0.06] hover:bg-[#27C93F] border border-white/[0.04] transition-colors duration-150 flex items-center justify-center group relative">
        <span className="w-1 h-1 rounded-full bg-transparent group-hover:bg-[#024D00] transition-colors duration-150" />
      </button>
    </div>
  );
}