import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="py-12 px-6 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/40 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center mb-3">
          <Icon size={20} aria-hidden="true" />
        </div>
      )}
      <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">{title}</h2>
      {description && (
        <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
