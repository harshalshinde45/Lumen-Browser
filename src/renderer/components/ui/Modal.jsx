import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, className = '' }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`w-full max-w-md bg-[var(--bg-modal)] backdrop-blur-2xl border border-[var(--border-color)] rounded-xl shadow-[var(--shadow-popover)] overflow-hidden flex flex-col text-[var(--text-primary)] ${className}`}
          >
            <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] bg-[var(--bg-hover)]">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
              <button 
                onClick={onClose}
                className="p-1 rounded text-[var(--text-muted)] hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-4 text-[var(--text-primary)]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
