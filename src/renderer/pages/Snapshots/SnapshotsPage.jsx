import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Camera, RotateCcw, Trash2, Layers, Clock } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';

export default function SnapshotsPage() {
  const { setActiveSidebarId } = useContext(BrowserContext);
  const { tabs, refreshSnapshotFromRestore } = useTabs();
  const [snapshots, setSnapshots] = useState([]);
  const [name, setName] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadSnapshots = useCallback(async () => {
    if (!window.lumen?.snapshots?.list) return;
    try {
      const list = await window.lumen.snapshots.list();
      setSnapshots(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('[SnapshotsPage] Failed to list snapshots:', err);
    }
  }, []);

  useEffect(() => {
    void loadSnapshots();
  }, [loadSnapshots]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!window.lumen?.snapshots?.save) return;
    const label = name.trim() || `Session (${tabs.length} tabs) — ${new Date().toLocaleTimeString()}`;
    await window.lumen.snapshots.save(label);
    setName('');
    setStatusMsg(`Saved snapshot "${label}".`);
    await loadSnapshots();
  };

  const handleRestore = async (snap) => {
    if (!window.lumen?.snapshots?.restore) return;
    const restored = await window.lumen.snapshots.restore(snap.id);
    if (refreshSnapshotFromRestore && restored) {
      refreshSnapshotFromRestore(restored);
    }
    setStatusMsg(`Restored "${snap.name}" (${snap.tabCount} tabs).`);
    setActiveSidebarId(null);
  };

  const handleDelete = async (id) => {
    if (!window.lumen?.snapshots?.delete) return;
    const updated = await window.lumen.snapshots.delete(id);
    setSnapshots(Array.isArray(updated) ? updated : []);
  };

  return (
    <InternalPageShell
      icon={Camera}
      title="Session Snapshots"
      subtitle="Save and restore complete multi-tab browsing sessions in SQLite"
    >
      {/* Create Snapshot Form */}
      <form
        onSubmit={handleSave}
        className="p-4 mb-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center shrink-0"
      >
        <input
          type="text"
          aria-label="Snapshot name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Name this snapshot (currently ${tabs.length} open ${tabs.length === 1 ? 'tab' : 'tabs'})...`}
          className="flex-1 h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <Button variant="primary" size="lg" type="submit">
          <Camera size={14} /> Save Current Session
        </Button>
      </form>

      {statusMsg && (
        <div role="status" className="px-3.5 py-2 mb-4 rounded-[var(--radius-md)] bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500 shrink-0">
          {statusMsg}
        </div>
      )}

      {/* Saved Snapshots List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pb-4">
        {snapshots.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No session snapshots saved yet"
            description="Save your current open tabs, groups, and workspaces to restore them cleanly anytime."
          />
        ) : (
          snapshots.map((snap) => (
            <div
              key={snap.id}
              className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">{snap.name}</h2>
                  <div className="flex items-center gap-3 mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                    <span className="flex items-center gap-1">
                      <Layers size={12} aria-hidden="true" /> {snap.tabCount} {snap.tabCount === 1 ? 'tab' : 'tabs'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={12} aria-hidden="true" /> {new Date(snap.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="primary" size="sm" onClick={() => void handleRestore(snap)}>
                    <RotateCcw size={12} /> Restore
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void handleDelete(snap.id)}
                    aria-label={`Delete snapshot ${snap.name}`}
                    title="Delete snapshot"
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>

              {snap.tabsPreview?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {snap.tabsPreview.map((t, idx) => (
                    <span
                      key={`${snap.id}-${idx}`}
                      title={t.url}
                      className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)] max-w-[220px] truncate"
                    >
                      {t.title}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </InternalPageShell>
  );
}
