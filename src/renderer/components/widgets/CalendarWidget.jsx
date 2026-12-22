import React from 'react';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';
import GlassCard from '../ui/GlassCard';

export default function CalendarWidget() {
  const date = new Date();
  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  
  return (
    <GlassCard className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest">Schedule</h4>
        <CalendarIcon size={14} className="text-white/30" />
      </div>
      
      <div className="mb-4">
        <div className="text-lg font-bold text-white">{date.toLocaleDateString(undefined, options)}</div>
        <div className="text-[11px] text-[#4FD1C5] mt-1 font-medium">3 Upcoming Meetings</div>
      </div>

      <div className="space-y-2 flex-1">
        <div className="flex items-start gap-3 p-2 rounded bg-white/[0.02] border-l-2 border-[#4FD1C5]">
          <div className="flex flex-col items-center justify-center shrink-0 w-8 h-8 rounded bg-black/30 text-xs font-bold text-white/80">
            10<span className="text-[8px] text-white/40">AM</span>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">Design Sync</div>
            <div className="text-[9px] text-white/40 flex items-center gap-1 mt-0.5">
              <Clock size={10} /> 10:00 - 11:00
            </div>
          </div>
        </div>
        <div className="flex items-start gap-3 p-2 rounded bg-white/[0.01] border-l-2 border-white/20">
          <div className="flex flex-col items-center justify-center shrink-0 w-8 h-8 rounded bg-black/20 text-xs font-bold text-white/60">
            1<span className="text-[8px] text-white/40">PM</span>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-white/70 truncate">Engineering Standup</div>
            <div className="text-[9px] text-white/30 flex items-center gap-1 mt-0.5">
              <Clock size={10} /> 13:00 - 13:30
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}