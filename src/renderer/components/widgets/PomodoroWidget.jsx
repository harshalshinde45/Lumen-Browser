import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react';
import GlassCard from '../ui/GlassCard';

const MODES = [
  { id: 'focus', label: 'Focus', seconds: 25 * 60 },
  { id: 'short', label: 'Short Break', seconds: 5 * 60 },
  { id: 'long', label: 'Long Break', seconds: 15 * 60 },
];

const CIRCUMFERENCE = 2 * Math.PI * 54;

export default function PomodoroWidget() {
  const [modeIdx, setModeIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MODES[0].seconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  const mode = MODES[modeIdx];
  const progress = timeLeft / mode.seconds;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const stop = useCallback(() => {
    clearInterval(intervalRef.current);
    setRunning(false);
  }, []);

  const start = () => {
    setRunning(true);
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          if (Notification.permission === 'granted') {
            new Notification('Lumen Browser — Pomodoro', { body: `${mode.label} session complete!`, icon: '/favicon.ico' });
          } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(perm => {
              if (perm === 'granted') new Notification('Lumen Browser — Pomodoro', { body: `${mode.label} session complete!` });
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const reset = () => { stop(); setTimeLeft(mode.seconds); };
  const togglePlay = () => running ? stop() : start();

  const switchMode = (idx) => {
    stop();
    setModeIdx(idx);
    setTimeLeft(MODES[idx].seconds);
  };

  useEffect(() => () => clearInterval(intervalRef.current), []);

  return (
    <GlassCard className="p-4 h-full flex flex-col items-center justify-between relative overflow-hidden">
      <div className="w-full">
        <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-2">POMODORO</h4>
        <div className="flex gap-1">
          {MODES.map((m, i) => (
            <button
              key={m.id}
              onClick={() => switchMode(i)}
              className={`flex-1 text-[9px] font-medium py-1 rounded transition-all ${modeIdx === i ? 'text-[var(--accent)] font-semibold bg-[var(--bg-active)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex items-center justify-center my-1">
        <svg width="110" height="110" viewBox="0 0 120 120" className="-rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--border-color)" strokeWidth="6" />
          <circle
            cx="60" cy="60" r="54"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="6"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-[22px] font-bold text-[var(--text-primary)] tracking-wider font-mono">{formatTime(timeLeft)}</span>
          <span className="text-[9px] text-[var(--text-muted)] mt-0.5 uppercase tracking-widest">{mode.label}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={reset} title="Reset" className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all">
          <RotateCcw size={14} />
        </button>
        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--text-inverse)] bg-[var(--accent)] shadow-lg transition-all hover:scale-105 active:scale-95"
        >
          {running ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
        </button>
        <button onClick={() => switchMode((modeIdx + 1) % MODES.length)} title="Skip" className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all">
          <SkipForward size={14} />
        </button>
      </div>
    </GlassCard>
  );
}
