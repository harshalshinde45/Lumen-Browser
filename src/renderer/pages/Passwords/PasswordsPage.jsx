import React, { useEffect, useState } from 'react';
import { Key, Plus, Eye, EyeOff, Trash2, Copy } from 'lucide-react';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';

export default function PasswordsPage() {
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
    <InternalPageShell
      icon={Key}
      title="Password Vault"
      subtitle={
        available
          ? 'Encrypted using your operating system protected keychain (Electron safeStorage)'
          : 'OS keychain encryption unavailable — saving disabled for safety'
      }
      actions={
        available && (
          <Button variant="primary" size="sm" onClick={() => setShowForm((s) => !s)}>
            <Plus size={13} /> Add Credential
          </Button>
        )
      }
    >
      {error && (
        <div role="alert" className="p-3 mb-4 rounded-[var(--radius-md)] bg-red-500/10 border border-red-500/30 text-xs text-red-400 shrink-0">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="p-4 mb-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0"
        >
          <input
            type="text"
            aria-label="Site name"
            placeholder="Site Name (e.g. GitHub)"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            required
            className="h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            aria-label="Website URL"
            placeholder="URL (e.g. github.com)"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            required
            className="h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            aria-label="Username or email"
            placeholder="Username or Email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="password"
            aria-label="Password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs focus:outline-none focus:border-[var(--accent)]"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Encrypt &amp; Save</Button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pb-4">
        {items.length > 0 ? (
          items.map((p) => (
            <div
              key={p.id}
              className="p-3.5 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{p.siteName}</div>
                <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                  {p.username} · {p.origin}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-mono text-[var(--text-secondary)] px-2">
                  {revealed[p.id] ? revealed[p.id] : '••••••••••••'}
                </span>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => void handleToggleReveal(p.id)}
                  aria-label={revealed[p.id] ? `Hide password for ${p.siteName}` : `Reveal password for ${p.siteName}`}
                  title={revealed[p.id] ? 'Hide password' : 'Reveal password'}
                >
                  {revealed[p.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => void handleCopy(p.id)}
                  aria-label={`Copy password for ${p.siteName}`}
                  title="Copy password"
                >
                  <Copy size={14} />
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => void handleDelete(p.id)}
                  aria-label={`Delete credential for ${p.siteName}`}
                  title="Delete credential"
                  className="hover:text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            icon={Key}
            title="No saved passwords yet"
            description="Credentials are encrypted via your OS keychain before touching SQLite."
          />
        )}
      </div>
    </InternalPageShell>
  );
}
