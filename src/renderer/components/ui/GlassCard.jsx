import React from 'react';

export default function GlassCard({
  children,
  className = '',
  elevated = false,
  interactive = false,
  onClick,
  style,
}) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={`${elevated ? 'aurora-glass-elevated' : 'aurora-glass'} ${
        interactive ? 'glass-panel-hover cursor-pointer' : ''
      } text-[var(--text-primary)] ${className}`}
    >
      {children}
    </div>
  );
}
