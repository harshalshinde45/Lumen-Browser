import React, { useContext, useMemo, useState } from 'react';
import { Sparkles, ArrowRight, Check, X } from 'lucide-react';
import { suggestWorkspaceOrganization } from '@shared/workspaceClassifier';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import Button from '../ui/Button';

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
      role="dialog"
      aria-modal="true"
      aria-label="Organize Tabs into Workspaces"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[var(--radius-lg)] border border-[var(--border-hover)] bg-[var(--bg-popover)] shadow-[var(--shadow-popover)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles size={15} aria-hidden="true" className="text-[var(--accent)]" />
              Organize Tabs into Workspaces
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Review domain-based suggestions — nothing moves until you approve.
            </p>
          </div>
          <Button variant="icon" size="sm" onClick={onClose} aria-label="Close modal">
            <X size={14} />
          </Button>
        </div>

        <div className="p-5 max-h-80 overflow-y-auto custom-scrollbar space-y-2.5">
          {appliedCount > 0 && (
            <div role="status" className="px-3 py-2 rounded-[var(--radius-md)] bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500">
              Moved {appliedCount} {appliedCount === 1 ? 'tab' : 'tabs'} into suggested workspaces.
            </div>
          )}

          {suggestions.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              All open tabs are already organized in matching workspaces.
            </div>
          ) : (
            suggestions.map((s) => (
              <div
                key={s.tabId}
                className="p-3 rounded-[var(--radius-md)] border border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                    {s.tabTitle}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-[var(--text-secondary)]">
                    <span>{workspaceLabel(s.fromWorkspaceId)}</span>
                    <ArrowRight size={11} aria-hidden="true" />
                    <span className="font-semibold text-[var(--accent)]">{s.toWorkspaceLabel}</span>
                    <span>· {s.reason}</span>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void handleApplyOne(s)}>
                  Move
                </Button>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-color)] flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
          {suggestions.length > 0 && (
            <Button variant="primary" size="sm" onClick={() => void handleApplyAll()}>
              <Check size={13} /> Apply All ({suggestions.length})
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
