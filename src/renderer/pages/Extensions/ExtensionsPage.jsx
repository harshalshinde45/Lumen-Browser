import React, { useEffect, useState } from 'react';
import { Puzzle, Search, Pin, FolderPlus, Trash2, ExternalLink, Info } from 'lucide-react';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Switch from '../../components/ui/Switch';
import EmptyState from '../../components/ui/EmptyState';

export default function ExtensionsPage() {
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

  const codePill = (text) => (
    <code className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-primary)] font-mono text-[11px]">
      {text}
    </code>
  );

  return (
    <InternalPageShell
      icon={Puzzle}
      title="Extensions"
      subtitle={`${extensions.filter((e) => e.enabled && e.isLoaded).length} active of ${extensions.length} installed`}
      actions={
        <Button variant="primary" size="sm" onClick={handleInstallUnpacked}>
          <FolderPlus size={13} /> Load Unpacked Extension
        </Button>
      }
    >
      {/* Honest Runtime Capabilities Notice (clean semantic JSX, zero raw Markdown backticks) */}
      <div className="p-3.5 mb-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-start gap-2.5 text-xs text-[var(--text-secondary)] leading-relaxed shrink-0">
        <Info size={15} aria-hidden="true" className="shrink-0 mt-0.5 text-[var(--accent)]" />
        <p>
          Lumen loads real unpacked Chromium MV2/MV3 extensions into this profile&apos;s session ({codePill('content_scripts')}, background workers, {codePill('chrome.storage')}, popups). Direct Chrome Web Store {codePill('.crx')} auto-install and Chrome-exclusive APIs ({codePill('chrome.identity')}, {codePill('chrome.sidePanel')}) are not supported by Electron&apos;s extension runtime.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 mb-4 rounded-[var(--radius-md)] bg-red-500/10 border border-red-500/30 text-xs text-red-400 shrink-0">
          {error}
        </div>
      )}

      <Input
        icon={Search}
        type="text"
        aria-label="Search installed extensions"
        placeholder="Search installed extensions..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-4 shrink-0"
      />

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5 pb-4">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Puzzle}
            title={query ? 'No matching extensions' : 'No extensions installed'}
            description="Select an unpacked Chromium extension folder containing a valid manifest.json to load it into this profile."
            action={
              !query && (
                <Button variant="primary" size="md" onClick={handleInstallUnpacked}>
                  <FolderPlus size={14} /> Load Unpacked Extension
                </Button>
              )
            }
          />
        ) : (
          filtered.map((ext) => (
            <div
              key={ext.id}
              className={`p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] transition-opacity ${
                ext.enabled ? '' : 'opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">{ext.name}</span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-secondary)] font-mono">
                      v{ext.version}
                    </span>
                    {ext.isLoaded && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-medium">
                        Loaded
                      </span>
                    )}
                    {ext.isPinned && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded border text-[var(--accent)] border-[var(--border-accent)] font-medium">
                        Pinned
                      </span>
                    )}
                  </div>
                  {ext.description && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{ext.description}</p>
                  )}
                  <p className="text-[11px] font-mono text-[var(--text-muted)] mt-1 truncate">{ext.path}</p>
                  {ext.permissions && ext.permissions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {ext.permissions.map((perm) => (
                        <span
                          key={perm}
                          className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-secondary)] font-mono"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {ext.popupPath && ext.isLoaded && (
                    <Button
                      variant="icon"
                      size="sm"
                      onClick={() => window.lumen.extensions.openPopup(ext.id)}
                      aria-label={`Open ${ext.name} popup`}
                      title="Open Extension Popup"
                    >
                      <ExternalLink size={14} />
                    </Button>
                  )}
                  <Button
                    variant="icon"
                    size="sm"
                    active={ext.isPinned}
                    onClick={() => handleTogglePin(ext.id)}
                    aria-label={ext.isPinned ? `Unpin ${ext.name}` : `Pin ${ext.name}`}
                    title={ext.isPinned ? 'Unpin' : 'Pin'}
                  >
                    <Pin size={14} />
                  </Button>
                  <Switch
                    checked={ext.enabled}
                    onChange={() => void handleToggle(ext.id)}
                    label={`${ext.enabled ? 'Disable' : 'Enable'} ${ext.name}`}
                  />
                  <Button
                    variant="icon"
                    size="sm"
                    onClick={() => handleRemove(ext.id)}
                    aria-label={`Remove ${ext.name}`}
                    title="Remove extension"
                    className="hover:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </InternalPageShell>
  );
}
