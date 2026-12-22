import React from 'react';
import { motion } from 'framer-motion';

export default function GlassButton({ children, className = '', variant = 'default', ...props }) {
  const baseStyles = "inline-flex items-center justify-center rounded-lg text-xs font-medium transition-all duration-150 focus:outline-none disabled:opacity-50 disabled:pointer-events-none select-none";
  
  const variants = {
    default: "bg-[var(--bg-hover)] text-[var(--text-primary)] hover:bg-[var(--bg-active)] border border-[var(--border-color)] hover:border-[var(--border-hover)]",
    primary: "bg-[var(--accent)] text-[var(--text-inverse)] hover:bg-[var(--accent-hover)] border border-transparent shadow-[var(--shadow-accent)]",
    ghost: "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent"
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}