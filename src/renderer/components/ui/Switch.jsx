import React from 'react';
import { motion } from 'framer-motion';

export default function Switch({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange && onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
        checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-hover)]'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 650, damping: 32 }}
        className={`pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm ${
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}
