import React from 'react';

const VARIANTS = {
  primary:
    'bg-[var(--accent)] text-[var(--text-on-accent)] border border-transparent hover:brightness-110 shadow-[var(--shadow-sm)] font-medium',
  aurora:
    'text-white border border-white/15 hover:brightness-110 shadow-[var(--shadow-accent)] font-medium [background:var(--aurora-gradient)]',
  secondary:
    'bg-[var(--glass-bg)] text-[var(--text-primary)] border border-[var(--border-color)] hover:bg-[var(--glass-bg-hover)] hover:border-[var(--border-hover)] shadow-[var(--glass-highlight)] font-medium',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] font-medium',
  danger:
    'bg-transparent text-red-400 border border-red-500/30 hover:bg-red-500/10 hover:border-red-500/50 font-medium',
  icon:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
};

const SIZES = {
  sm: 'h-7 px-2.5 text-xs rounded-[var(--radius-sm)] gap-1.5',
  md: 'h-8 px-3 text-xs rounded-[var(--radius-md)] gap-1.5',
  lg: 'h-9 px-4 text-[13px] rounded-[var(--radius-md)] gap-2',
  iconSm: 'h-7 w-7 p-0 rounded-[var(--radius-sm)]',
  iconMd: 'h-8 w-8 p-0 rounded-[var(--radius-md)]',
};

export default function Button({
  variant = 'secondary',
  size = 'md',
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  const sizeClass =
    variant === 'icon'
      ? size === 'sm'
        ? SIZES.iconSm
        : SIZES.iconMd
      : SIZES[size] || SIZES.md;

  const activeClass = active
    ? 'aurora-active-nav text-[var(--text-primary)]'
    : '';

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform,filter] duration-150 active:scale-[0.98] select-none disabled:opacity-40 disabled:pointer-events-none ${VARIANTS[variant] || VARIANTS.secondary} ${sizeClass} ${activeClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
