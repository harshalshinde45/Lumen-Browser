import React, { useState, useEffect, useCallback } from 'react';
import { Activity, Cpu, HardDrive, Moon, RefreshCw, X, Layers } from 'lucide-react';
import useTabs from '../../hooks/useTabs';

export default function ResourceMonitorPage() {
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

  const handleClose = async (tabId) => {
    await closeTab(tabId);
    void fetchMetrics();
  };

  const activeCount = metrics?.tabs?.filter((t) => t.status === 'active' || t.status === 'split' || t.status === 'background').length || 0;
  const suspendedCount = metrics?.tabs?.filter((t) => t.status === 'suspended').length || 0;

  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
            <Activity size={20} style={{ color: 'var(--accent)' }} />
            Resource Monitor
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Live Electron process memory &amp; CPU metrics via Chromium OS process reporting
          </p>
        </div>
        <button
          onClick={() => void fetchMetrics()}
          className="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] font-medium">
            <HardDrive size={13} style={{ color: 'var(--accent)' }} /> Total Memory
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 font-mono">
            {metrics ? `${metrics.totalMemoryMB.toFixed(1)} MB` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] font-medium">
            <Cpu size={13} className="text-emerald-400" /> Total CPU
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 font-mono">
            {metrics ? `${metrics.totalCpuPercent.toFixed(1)}%` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] font-medium">
            <Layers size={13} className="text-sky-400" /> OS Processes
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 font-mono">
            {metrics ? metrics.processCount : '—'}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] font-medium">
            <Moon size={13} className="text-amber-400" /> Active / Suspended
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 font-mono">
            {activeCount} / {suspendedCount}
          </div>
        </div>
      </div>

      {/* Per-Tab Breakdown */}
      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Open Tabs ({metrics?.tabs?.length || 0})
          </h2>
          <span className="text-[10px] text-[var(--text-muted)]">
            Suspending background tabs destroys their Chromium WebContentsView to reclaim RAM
          </span>
        </div>

        {loading && !metrics ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">Collecting process metrics...</div>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {(metrics?.tabs || []).map((tab) => (
              <div
                key={tab.tabId}
                className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)]/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => selectTab(tab.tabId)}
                    className="text-xs font-medium text-[var(--text-primary)] hover:underline truncate block max-w-md text-left"
                  >
                    {tab.title}
                  </button>
                  <div className="text-[10px] text-[var(--text-muted)] truncate max-w-md">
                    {tab.url}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      tab.status === 'active'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : tab.status === 'split'
                        ? 'bg-sky-500/15 text-sky-400'
                        : tab.status === 'suspended'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
                    }`}
                  >
                    {tab.status}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-secondary)] w-16 text-right">
                    {tab.osPid ? `PID ${tab.osPid}` : '—'}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-primary)] w-20 text-right">
                    {tab.memoryMB > 0 ? `${tab.memoryMB.toFixed(1)} MB` : '0.0 MB'}
                  </span>
                  <div className="flex items-center gap-1 w-24 justify-end">
                    {tab.status === 'background' && (
                      <button
                        onClick={() => void handleSuspend(tab.tabId)}
                        title="Suspend tab to save memory"
                        className="px-2 py-1 rounded-md border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        Suspend
                      </button>
                    )}
                    <button
                      onClick={() => void handleClose(tab.tabId)}
                      title="Close tab"
                      className="p-1 rounded-md text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Chromium / Electron Process List */}
      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-color)]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Electron &amp; Chromium Processes ({metrics?.processes?.length || 0})
          </h2>
        </div>
        <div className="divide-y divide-[var(--border-color)] max-h-64 overflow-y-auto custom-scrollbar">
          {(metrics?.processes || []).map((proc) => (
            <div key={proc.pid} className="px-4 py-2 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-[10px] text-[var(--text-muted)] w-16">#{proc.pid}</span>
                <span className="font-medium text-[var(--text-primary)]">{proc.type}</span>
                {proc.name !== proc.type && (
                  <span className="text-[11px] text-[var(--text-muted)] truncate">{proc.name}</span>
                )}
              </div>
              <div className="flex items-center gap-4 font-mono text-[11px]">
                <span className="text-[var(--text-secondary)] w-14 text-right">{proc.cpuPercent.toFixed(1)}%</span>
                <span className="text-[var(--text-primary)] w-20 text-right">{proc.memoryMB.toFixed(1)} MB</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
