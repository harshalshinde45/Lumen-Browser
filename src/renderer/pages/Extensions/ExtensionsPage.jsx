import React, { useContext, useEffect, useState } from 'react';
import { Puzzle, Search, ToggleLeft, ToggleRight, Pin, FolderPlus, Trash2, ExternalLink, Info } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function ExtensionsPage() {
  const { settings } = useContext(BrowserContext);
  const [extensions, setExtensions] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const loadExtensions = async () => {
    if (!window.lumen?.extensions?.list) return;
    setExtensions(await window.lumen.extensions.list());
  };

  useEffect(() => {
    void loadExtensions();
  }, []);

  const handleInstallUnpacked = async () => {
    setError('');
    if (!window.lumen?.extensions?.installFromPicker) return;
    const res = await window.lumen.extensions.installFromPicker();
    if (res.canceled) return;
    if (!res.installed) {
      setError(res.error || 'Failed to install extension.');
      return;
    }
    await loadExtensions();
  };

  const handleToggle = async (id) => {
    setExtensions(await window.lumen.extensions.toggle(id));
  };

  const handleTogglePin = async (id) => {
    setExtensions(await window.lumen.extensions.togglePin(id));
  };

  const handleRemove = async (id) => {
    setExtensions(await window.lumen.extensions.remove(id));
  };

  const filtered = extensions.filter(
    (ext) =>
      ext.name.toLowerCase().includes(query.toLowerCase()) ||
      ext.description.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 flex items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Puzzle size={20} style={{ color: settings.accentColor }} />
            Extensions
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {extensions.filter((e) => e.enabled && e.isLoaded).length} active of {extensions.length} installed
          </p>
        </div>
        <button
          onClick={handleInstallUnpacked}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg bg-[var(--accent)] text-[var(--text-inverse)] hover:opacity-90 transition-all"
        >
          <FolderPlus size={13} /> Load Unpacked Extension
        </button>
      </div>

      {/* Honest Runtime Capabilities Notice */}
      <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-start gap-2.5 text-[11px] text-[var(--text-secondary)] shrink-0">
        <Info size={14} className="shrink-0 mt-0.5 text-[var(--accent)]" />
        <div>
          Lumen loads real unpacked Chromium MV2/MV3 extensions into this profile&apos;s session (`content_scripts`, background workers, `chrome.storage`, popups). Direct Chrome Web Store `.crx` auto-install and Chrome-exclusive APIs (such as `chrome.identity` and `chrome.sidePanel`) are not yet supported by Electron&apos;s extension runtime.
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-300 shrink-0">
          {error}
        </div>
      )}

      <div className="relative shrink-0">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          placeholder="Search installed extensions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="space-y-2.5">
          {filtered.map((ext) => (
            <div
              key={ext.id}
              className={`p-4 rounded-xl border transition-all ${ext.enabled ? 'border-[var(--border-color)] bg-[var(--bg-card)]' : 'border-[var(--border-color)] bg-[var(--bg-card)] opacity-60'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">{ext.name}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] font-mono">
                      v{ext.version}
                    </span>
                    {ext.isLoaded && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-medium">
                        Loaded
                      </span>
                    )}
                    {ext.isPinned && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded border text-[var(--accent)] border-[var(--border-accent)] font-medium">
                        Pinned
                      </span>
                    )}
                  </div>
                  {ext.description && (
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{ext.description}</p>
                  )}
                  <p className="text-[9px] font-mono text-[var(--text-muted)] mt-1 truncate">{ext.path}</p>
                  {ext.permissions && ext.permissions.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {ext.permissions.map((perm) => (
                        <span
                          key={perm}
                          className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] font-mono"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {ext.popupPath && ext.isLoaded && (
                    <button
                      onClick={() => window.lumen.extensions.openPopup(ext.id)}
                      title="Open Extension Popup"
                      className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <ExternalLink size={13} />
                    </button>
                  )}
                  <button
                    onClick={() => handleTogglePin(ext.id)}
                    title={ext.isPinned ? 'Unpin' : 'Pin'}
                    className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                    style={ext.isPinned ? { color: settings.accentColor } : {}}
                  >
                    <Pin size={13} />
                  </button>
                  <button
                    onClick={() => handleToggle(ext.id)}
                    className="p-1 transition-colors"
                    title={ext.enabled ? 'Disable' : 'Enable'}
                  >
                    {ext.enabled ? (
                      <ToggleRight size={22} style={{ color: settings.accentColor }} />
                    ) : (
                      <ToggleLeft size={22} className="text-[var(--text-muted)]" />
                    )}
                  </button>
                  <button
                    onClick={() => handleRemove(ext.id)}
                    title="Remove extension"
                    className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/15 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-14 text-xs text-[var(--text-muted)] italic">
              No extensions installed yet. Click &ldquo;Load Unpacked Extension&rdquo; to select a folder containing a Chromium manifest.json.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
