import React, { forwardRef } from 'react';

const GlassInput = forwardRef(({ className = '', icon, ...props }, ref) => {
  return (
    <div className="relative w-full flex items-center">
      {icon && (
        <span className="absolute left-3 text-[var(--text-muted)] pointer-events-none">
          {icon}
        </span>
      )}
      <input
        ref={ref}
        className={`w-full h-8 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-input-focus)] transition-colors ${icon ? 'pl-9 pr-3' : 'px-3'} ${className}`}
        {...props}
      />
    </div>
  );
});

GlassInput.displayName = 'GlassInput';
export default GlassInput;