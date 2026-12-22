import React from 'react';

export default function InternalPageShell({
  icon: Icon,
  title,
  subtitle,
  actions,
  children,
  maxWidth = 'max-w-5xl',
}) {
  return (
    <div className={`w-full ${maxWidth} mx-auto h-full flex flex-col animate-fade-in text-[var(--text-primary)]`}>
      <header className="pb-4 mb-5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
            {Icon && <Icon size={20} aria-hidden="true" className="shrink-0 text-[var(--accent)]" />}
            <span className="truncate">{title}</span>
          </h1>
          {subtitle && (
            <p className="text-xs text-[var(--text-secondary)] mt-1 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </header>

      <div className="flex-1 min-h-0 flex flex-col">{children}</div>
    </div>
  );
}
