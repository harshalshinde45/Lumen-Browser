import React, { useContext, useEffect, useState } from 'react';
import { Key, Plus, Eye, EyeOff, Trash2, ShieldCheck, Copy } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function PasswordsPage() {
  const { settings } = useContext(BrowserContext);
  const [available, setAvailable] = useState(true);
  const [items, setItems] = useState([]);
  const [revealed, setRevealed] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [siteName, setSiteName] = useState('');
  const [origin, setOrigin] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    if (!window.lumen?.security?.listCredentials) return;
    const res = await window.lumen.security.listCredentials();
    setAvailable(res.available);
    setItems(res.items || []);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    if (!siteName.trim() || !origin.trim() || !username.trim() || !password) return;
    try {
      const normalizedOrigin = origin.startsWith('http') ? origin.trim() : `https://${origin.trim()}`;
      await window.lumen.security.saveCredential({
        siteName: siteName.trim(),
        origin: normalizedOrigin,
        username: username.trim(),
        password,
      });
      setSiteName('');
      setOrigin('');
      setUsername('');
      setPassword('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err?.message || 'Failed to save credential.');
    }
  };

  const handleToggleReveal = async (id) => {
    if (revealed[id]) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    const secret = await window.lumen.security.revealCredential(id);
    if (secret !== null) {
      setRevealed((prev) => ({ ...prev, [id]: secret }));
    }
  };

  const handleCopy = async (id) => {
    const secret = revealed[id] || (await window.lumen.security.revealCredential(id));
    if (secret && navigator.clipboard) {
      await navigator.clipboard.writeText(secret);
    }
  };

  const handleDelete = async (id) => {
    await window.lumen.security.deleteCredential(id);
    setRevealed((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    await load();
  };

  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Key size={20} style={{ color: settings.accentColor }} />
            Password Vault
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5">
            <ShieldCheck size={12} className={available ? 'text-emerald-400' : 'text-amber-400'} />
            {available
              ? 'Encrypted using your operating system protected keychain (Electron safeStorage)'
              : 'OS keychain encryption unavailable — saving disabled for safety'}
          </p>
        </div>
        {available && (
          <button
            onClick={() => setShowForm((s) => !s)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg bg-[var(--accent)] text-[var(--text-inverse)] hover:opacity-90 transition-all"
          >
            <Plus size={13} /> Add Credential
          </button>
        )}
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-300">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAdd} className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
          <input
            type="text"
            placeholder="Site Name (e.g. GitHub)"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            required
            className="h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            placeholder="URL (e.g. github.com)"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            required
            className="h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            placeholder="Username or Email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 text-xs text-[var(--text-muted)]">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--text-inverse)]">Encrypt & Save</button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
        {items.length > 0 ? (
          items.map((p) => (
            <div key={p.id} className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-primary)] truncate">{p.siteName}</div>
                <div className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">{p.username} · {p.origin}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-mono text-[var(--text-secondary)] px-2">
                  {revealed[p.id] ? revealed[p.id] : '••••••••••••'}
                </span>
                <button
                  onClick={() => handleToggleReveal(p.id)}
                  title={revealed[p.id] ? 'Hide password' : 'Reveal password'}
                  className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  {revealed[p.id] ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  onClick={() => handleCopy(p.id)}
                  title="Copy password"
                  className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Copy size={13} />
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  title="Delete credential"
                  className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/15"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">
            No saved passwords yet. Credentials are encrypted via OS keychain before touching SQLite.
          </div>
        )}
      </div>
    </div>
  );
}
