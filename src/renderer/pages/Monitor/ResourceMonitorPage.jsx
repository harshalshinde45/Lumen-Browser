import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Activity, Cpu, HardDrive, Moon, RefreshCw, X, Layers } from 'lucide-react';
import { isInternalUrl } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';

export default function ResourceMonitorPage() {
  const { setActiveSidebarId } = useContext(BrowserContext);
  const { suspendTab, closeTab, selectTab } = useTabs();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = useCallback(async () => {
    if (!window.lumen?.tabs?.getMetrics) return;
    try {
      const data = await window.lumen.tabs.getMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('[ResourceMonitor] Failed to read metrics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMetrics();
    const timer = setInterval(() => {
      void fetchMetrics();
    }, 2000);
    return () => clearInterval(timer);
  }, [fetchMetrics]);

  const handleSuspend = async (tabId) => {
    await suspendTab(tabId);
    void fetchMetrics();
  };

  const handleSuspendAllBackground = async () => {
    if (!window.lumen?.tabs?.suspendInactive) return;
    await window.lumen.tabs.suspendInactive();
    void fetchMetrics();
  };

  const handleClose = async (tabId) => {
    await closeTab(tabId);
    void fetchMetrics();
  };

  const activeCount =
    metrics?.tabs?.filter((t) => t.status === 'active' || t.status === 'split' || t.status === 'background').length || 0;
  const backgroundCount = metrics?.tabs?.filter((t) => t.status === 'background').length || 0;
  const suspendedCount = metrics?.tabs?.filter((t) => t.status === 'suspended').length || 0;

  return (
    <InternalPageShell
      icon={Activity}
      title="Resource Monitor"
      subtitle="Real Electron & Chromium OS process memory and CPU telemetry"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={backgroundCount === 0}
            onClick={() => void handleSuspendAllBackground()}
          >
            <Moon size={13} /> Suspend Background ({backgroundCount})
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void fetchMetrics()}>
            <RefreshCw size={13} /> Refresh
          </Button>
        </div>
      }
    >
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-5 pb-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium">
              <HardDrive size={14} aria-hidden="true" className="text-[var(--accent)]" /> Total Memory
            </div>
            <div className="text-2xl font-semibold text-[var(--text-primary)] mt-1.5 font-mono tabular-nums">
              {metrics ? `${metrics.totalMemoryMB.toFixed(1)} MB` : '—'}
            </div>
          </div>
          <div className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium">
              <Cpu size={14} aria-hidden="true" className="text-emerald-500" /> Total CPU
            </div>
            <div className="text-2xl font-semibold text-[var(--text-primary)] mt-1.5 font-mono tabular-nums">
              {metrics ? `${metrics.totalCpuPercent.toFixed(1)}%` : '—'}
            </div>
          </div>
          <div className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium">
              <Layers size={14} aria-hidden="true" className="text-sky-500" /> OS Processes
            </div>
            <div className="text-2xl font-semibold text-[var(--text-primary)] mt-1.5 font-mono tabular-nums">
              {metrics ? metrics.processCount : '—'}
            </div>
          </div>
          <div className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium">
              <Moon size={14} aria-hidden="true" className="text-amber-500" /> Active / Suspended
            </div>
            <div className="text-2xl font-semibold text-[var(--text-primary)] mt-1.5 font-mono tabular-nums">
              {activeCount} / {suspendedCount}
            </div>
          </div>
        </div>

        {/* Per-Tab Breakdown */}
        <section className="rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Open Tabs ({metrics?.tabs?.length || 0})
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">
              Suspending background tabs destroys their Chromium WebContentsView to reclaim RAM
            </span>
          </div>

          {loading && !metrics ? (
            <div className="p-8 text-center text-xs text-[var(--text-secondary)]">Collecting process metrics...</div>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {(metrics?.tabs || []).map((tab) => (
                <div
                  key={tab.tabId}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        selectTab(tab.tabId);
                        setActiveSidebarId(isInternalUrl(tab.url) ? 'home' : null);
                      }}
                      className="text-[13px] font-medium text-[var(--text-primary)] hover:underline truncate block max-w-md text-left"
                    >
                      {tab.title}
                    </button>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate max-w-md">
                      {tab.url}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold uppercase ${
                        tab.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : tab.status === 'split'
                          ? 'bg-sky-500/15 text-sky-500'
                          : tab.status === 'suspended'
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {tab.status}
                    </span>
                    <span className="hidden sm:inline text-xs font-mono tabular-nums text-[var(--text-secondary)] w-20 text-right">
                      {tab.osPid ? `PID ${tab.osPid}` : '—'}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[var(--text-primary)] w-20 text-right">
                      {tab.memoryMB > 0 ? `${tab.memoryMB.toFixed(1)} MB` : '0.0 MB'}
                    </span>
                    <div className="flex items-center gap-1 w-24 justify-end">
                      {tab.status === 'background' && (
                        <Button variant="secondary" size="sm" onClick={() => void handleSuspend(tab.tabId)}>
                          Suspend
                        </Button>
                      )}
                      <Button
                        variant="icon"
                        size="sm"
                        onClick={() => void handleClose(tab.tabId)}
                        aria-label={`Close tab ${tab.title}`}
                        title="Close tab"
                        className="hover:text-red-400 hover:bg-red-500/10"
                      >
                        <X size={13} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Electron & Chromium Process List */}
        <section className="rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-color)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Electron &amp; Chromium Processes ({metrics?.processes?.length || 0})
            </h2>
          </div>
          <div className="divide-y divide-[var(--border-color)] max-h-64 overflow-y-auto custom-scrollbar">
            {(metrics?.processes || []).map((proc) => (
              <div key={proc.pid} className="px-4 py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)] w-16">#{proc.pid}</span>
                  <span className="font-medium text-[var(--text-primary)]">{proc.type}</span>
                  {proc.name !== proc.type && (
                    <span className="text-xs text-[var(--text-secondary)] truncate">{proc.name}</span>
                  )}
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums text-xs">
                  <span className="text-[var(--text-secondary)] w-14 text-right">{proc.cpuPercent.toFixed(1)}%</span>
                  <span className="text-[var(--text-primary)] w-20 text-right">{proc.memoryMB.toFixed(1)} MB</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </InternalPageShell>
  );
}
