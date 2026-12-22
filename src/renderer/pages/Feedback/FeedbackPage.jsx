import React, { useContext } from 'react';
import { MessageSquare } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function FeedbackPage() {
  const { settings } = useContext(BrowserContext);
  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <MessageSquare size={20} style={{ color: settings.accentColor }} />
          Send Feedback
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Help us improve Lumen Browser</p>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-5 shadow-sm space-y-3">
          <textarea
            placeholder="Share your thoughts, suggestions, or bug reports..."
            rows={4}
            className="w-full bg-[var(--bg-input)] border border-[var(--border-color)] rounded-lg p-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
          />
          <button className="w-full py-2 rounded-lg text-xs font-semibold text-[var(--text-inverse)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-all shadow-sm">
            Submit Feedback
          </button>
        </div>
      </div>
    </div>
  );
}
