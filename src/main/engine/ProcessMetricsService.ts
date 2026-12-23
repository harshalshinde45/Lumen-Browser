import { app, type WebContentsView } from 'electron';
import type {
  ProcessMetricEntry,
  ResourceMetricsSnapshot,
  TabResourceEntry,
  TabState,
  ViewportBounds,
} from '@shared/types';
import { isInternalUrl } from '@shared/url';

export interface MeasurableTab {
  state: TabState;
  view: WebContentsView | null;
  isShowingInternalOrigin: boolean;
}

export function collectResourceMetrics(options: {
  tabs: MeasurableTab[];
  activeTabId: string;
  splitTabId: string | null;
  lastLeftBounds: ViewportBounds | null;
  lastRightBounds: ViewportBounds | null;
}): ResourceMetricsSnapshot {
  const { tabs, activeTabId, splitTabId, lastLeftBounds, lastRightBounds } = options;
  const appMetrics = app.getAppMetrics();
  const pidMap = new Map<number, { memoryMB: number; cpuPercent: number }>();

  let totalMemoryMB = 0;
  let totalCpuPercent = 0;

  const processes: ProcessMetricEntry[] = appMetrics.map((m) => {
    const memMB = Math.round(((m.memory?.workingSetSize || 0) / 1024) * 10) / 10;
    const cpu = Math.round((m.cpu?.percentCPUUsage || 0) * 10) / 10;
    totalMemoryMB += memMB;
    totalCpuPercent += cpu;
    pidMap.set(m.pid, { memoryMB: memMB, cpuPercent: cpu });
    return {
      pid: m.pid,
      type: m.type,
      name: m.name || m.type,
      memoryMB: memMB,
      cpuPercent: cpu,
    };
  });

  const tabEntries: TabResourceEntry[] = tabs.map((managed) => {
    const isInternal = isInternalUrl(managed.state.url) || managed.isShowingInternalOrigin;
    const hasLiveView = Boolean(managed.view && !managed.view.webContents.isDestroyed());
    const osPid = hasLiveView ? managed.view!.webContents.getOSProcessId() : null;
    const proc = osPid !== null ? pidMap.get(osPid) : undefined;

    let status: TabResourceEntry['status'] = 'background';
    if (isInternal) status = 'internal';
    else if (managed.state.isSuspended || !hasLiveView) status = 'suspended';
    else if (managed.state.id === activeTabId) status = 'active';
    else if (managed.state.id === splitTabId) status = 'split';

    return {
      tabId: managed.state.id,
      title: managed.state.title,
      url: managed.state.url,
      workspaceId: managed.state.workspaceId,
      status,
      osPid,
      memoryMB: proc?.memoryMB ?? 0,
      cpuPercent: proc?.cpuPercent ?? 0,
      isSuspended: managed.state.isSuspended,
      isAudible: managed.state.isAudible,
    };
  });

  return {
    capturedAt: new Date().toISOString(),
    totalMemoryMB: Math.round(totalMemoryMB * 10) / 10,
    totalCpuPercent: Math.round(totalCpuPercent * 10) / 10,
    processCount: processes.length,
    splitLayout: {
      active: Boolean(lastLeftBounds && lastRightBounds),
      leftBounds: lastLeftBounds ? { ...lastLeftBounds } : null,
      rightBounds: lastRightBounds ? { ...lastRightBounds } : null,
    },
    tabs: tabEntries,
    processes: processes.sort((a, b) => b.memoryMB - a.memoryMB),
  };
}
