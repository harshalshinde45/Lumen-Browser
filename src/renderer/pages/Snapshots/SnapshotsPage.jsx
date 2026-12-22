import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Camera, RotateCcw, Trash2, Layers, Clock } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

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
    setStatusMsg(`Saved snapshot "${label}"`);
    await loadSnapshots();
  };

  const handleRestore = async (snap) => {
    if (!window.lumen?.snapshots?.restore) return;
    const restored = await window.lumen.snapshots.restore(snap.id);
    if (refreshSnapshotFromRestore && restored) {
      refreshSnapshotFromRestore(restored);
    }
    setStatusMsg(`Restored "${snap.name}" (${snap.tabCount} tabs)`);
    setActiveSidebarId(null);
  };

  const handleDelete = async (id) => {
    if (!window.lumen?.snapshots?.delete) return;
    const updated = await window.lumen.snapshots.delete(id);
    setSnapshots(Array.isArray(updated) ? updated : []);
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
          <Camera size={20} style={{ color: 'var(--accent)' }} />
          Session Snapshots
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Save and restore complete multi-tab browsing sessions in SQLite
        </p>
      </div>

      {/* Create Snapshot Form */}
      <form
        onSubmit={handleSave}
        className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Name this snapshot (currently ${tabs.length} open ${tabs.length === 1 ? 'tab' : 'tabs'})...`}
          className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          className="px-4 h-9 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 shrink-0"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Camera size={13} /> Save Current Session
        </button>
      </form>

      {statusMsg && (
        <div className="px-3.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
          {statusMsg}
        </div>
      )}

      {/* Saved Snapshots List */}
      <div className="space-y-3">
        {snapshots.length === 0 ? (
          <div className="p-10 rounded-xl border border-dashed border-[var(--border-color)] text-center">
            <Layers size={24} className="mx-auto text-[var(--text-muted)] mb-2" />
            <p className="text-xs font-medium text-[var(--text-secondary)]">No session snapshots saved yet</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              Save your current tabs, groups, and workspaces to restore them cleanly anytime.
            </p>
          </div>
        ) : (
          snapshots.map((snap) => (
            <div
              key={snap.id}
              className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{snap.name}</h3>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <Layers size={11} /> {snap.tabCount} {snap.tabCount === 1 ? 'tab' : 'tabs'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {new Date(snap.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => void handleRestore(snap)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <RotateCcw size={12} /> Restore
                  </button>
                  <button
                    onClick={() => void handleDelete(snap.id)}
                    title="Delete snapshot"
                    className="p-1.5 rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:text-red-400 hover:border-red-500/40 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {snap.tabsPreview?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {snap.tabsPreview.map((t, idx) => (
                    <span
                      key={`${snap.id}-${idx}`}
                      title={t.url}
                      className="px-2 py-0.5 rounded-md bg-[var(--bg-hover)] text-[10px] text-[var(--text-secondary)] max-w-[200px] truncate"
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
    </div>
  );
}
