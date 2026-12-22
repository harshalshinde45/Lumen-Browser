import React from 'react';

export default function GlassCard({ children, className = '', onClick, style }) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={`lumen-card text-[var(--text-primary)] transition-colors ${className}`}
    >
      {children}
    </div>
  );
}
