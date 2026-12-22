import React, { useContext, useMemo, useState } from 'react';
import { Sparkles, ArrowRight, Check, X } from 'lucide-react';
import { suggestWorkspaceOrganization } from '@shared/workspaceClassifier';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function WorkspaceOrganizerModal({ isOpen, onClose }) {
  const { workspaces } = useContext(BrowserContext);
  const { tabs, moveTabToWorkspace } = useTabs();
  const [appliedCount, setAppliedCount] = useState(0);

  const suggestions = useMemo(
    () => suggestWorkspaceOrganization(tabs, workspaces),
    [tabs, workspaces]
  );

  if (!isOpen) return null;

  const handleApplyAll = async () => {
    for (const s of suggestions) {
      await moveTabToWorkspace(s.tabId, s.toWorkspaceId);
    }
    setAppliedCount(suggestions.length);
  };

  const handleApplyOne = async (s) => {
    await moveTabToWorkspace(s.tabId, s.toWorkspaceId);
    setAppliedCount((c) => c + 1);
  };

  const workspaceLabel = (id) => workspaces.find((w) => w.id === id)?.label || id;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles size={15} style={{ color: 'var(--accent)' }} />
              Organize Tabs into Workspaces
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Review domain-based suggestions — nothing moves until you approve.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-5 max-h-80 overflow-y-auto custom-scrollbar space-y-2.5">
          {appliedCount > 0 && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
              Moved {appliedCount} {appliedCount === 1 ? 'tab' : 'tabs'} into suggested workspaces.
            </div>
          )}

          {suggestions.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              All open tabs are already organized in matching workspaces.
            </div>
          ) : (
            suggestions.map((s) => (
              <div
                key={s.tabId}
                className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {s.tabTitle}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px] text-[var(--text-muted)]">
                    <span>{workspaceLabel(s.fromWorkspaceId)}</span>
                    <ArrowRight size={10} />
                    <span className="font-semibold text-[var(--accent)]">{s.toWorkspaceLabel}</span>
                    <span>· {s.reason}</span>
                  </div>
                </div>
                <button
                  onClick={() => void handleApplyOne(s)}
                  className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text-primary)] shrink-0"
                >
                  Move
                </button>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-color)] flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            Close
          </button>
          {suggestions.length > 0 && (
            <button
              onClick={() => void handleApplyAll()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Check size={13} /> Apply All ({suggestions.length})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
