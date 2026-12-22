import React, { useContext } from 'react';
import { Key } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function PasswordsPage() {
  const { passwords, settings } = useContext(BrowserContext);

  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Key size={20} style={{ color: settings.accentColor }} />
          Passwords & Security
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Manage saved credentials securely</p>
      </div>
      <div className="space-y-2">
        {passwords && passwords.length > 0 ? (
          passwords.map(p => (
            <div key={p.id} className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">{p.site}</div>
                <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{p.username}</div>
              </div>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">••••••••</span>
            </div>
          ))
        ) : (
          <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">No passwords saved.</div>
        )}
      </div>
    </div>
  );
}
