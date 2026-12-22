import React from 'react';

export default function GlassCard({ children, className = '', ...props }) {
  return (
    <div 
      className={`rounded-[var(--radius-lg,16px)] border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] backdrop-blur-[var(--glass-blur,20px)] text-[var(--text-primary)] transition-colors ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}