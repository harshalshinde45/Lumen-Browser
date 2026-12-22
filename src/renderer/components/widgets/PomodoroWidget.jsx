import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react';
import GlassCard from '../ui/GlassCard';

const MODES = [
  { id: 'focus', label: 'Focus', fullLabel: 'Focus (25m)', seconds: 25 * 60 },
  { id: 'short', label: 'Short', fullLabel: 'Short Break (5m)', seconds: 5 * 60 },
  { id: 'long', label: 'Long', fullLabel: 'Long Break (15m)', seconds: 15 * 60 },
];

const CIRCUMFERENCE = 2 * Math.PI * 52;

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
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Lumen Browser — Pomodoro', { body: `${mode.fullLabel} complete!` });
          } else if (typeof Notification !== 'undefined' && Notification.permission !== 'denied') {
            Notification.requestPermission().then((perm) => {
              if (perm === 'granted') {
                new Notification('Lumen Browser — Pomodoro', { body: `${mode.fullLabel} complete!` });
              }
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const reset = () => {
    stop();
    setTimeLeft(mode.seconds);
  };
  const togglePlay = () => (running ? stop() : start());

  const switchMode = (idx) => {
    stop();
    setModeIdx(idx);
    setTimeLeft(MODES[idx].seconds);
  };

  useEffect(() => () => clearInterval(intervalRef.current), []);

  return (
    <GlassCard className="p-4 h-full min-h-[210px] flex flex-col items-center justify-between relative overflow-hidden">
      <div className="w-full">
        <h3 className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
          Pomodoro
        </h3>
        <div role="tablist" aria-label="Pomodoro timer mode" className="flex gap-1 bg-[var(--bg-surface)] p-0.5 rounded-[var(--radius-sm)] border border-[var(--border-color)]">
          {MODES.map((m, i) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={modeIdx === i}
              title={m.fullLabel}
              onClick={() => switchMode(i)}
              className={`flex-1 whitespace-nowrap text-[11px] font-medium py-1 px-1.5 rounded-[4px] transition-colors ${
                modeIdx === i
                  ? 'text-[var(--accent)] bg-[var(--bg-active)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex items-center justify-center my-1.5">
        <svg width="104" height="104" viewBox="0 0 120 120" className="-rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--border-color)" strokeWidth="6" />
          <circle
            cx="60"
            cy="60"
            r="52"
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
          <span className="text-xl font-semibold text-[var(--text-primary)] tracking-wide font-mono tabular-nums">
            {formatTime(timeLeft)}
          </span>
          <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider">
            {mode.label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={reset}
          aria-label="Reset timer"
          title="Reset"
          className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <RotateCcw size={14} />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          aria-label={running ? 'Pause timer' : 'Start timer'}
          className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-on-accent)] bg-[var(--accent)] hover:brightness-110 shadow-[var(--shadow-sm)] transition-all"
        >
          {running ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
        </button>
        <button
          type="button"
          onClick={() => switchMode((modeIdx + 1) % MODES.length)}
          aria-label="Next timer mode"
          title="Skip to next mode"
          className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <SkipForward size={14} />
        </button>
      </div>
    </GlassCard>
  );
}
