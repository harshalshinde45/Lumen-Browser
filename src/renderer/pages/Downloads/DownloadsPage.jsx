import React, { useContext } from 'react';
import {
  Download, X, Pause, Play, RotateCw, FolderOpen, ExternalLink, Trash2, Folder
} from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val.toFixed(u === 0 ? 0 : 1)} ${units[u]}`;
}

export default function DownloadsPage() {
  const {
    downloads,
    downloadDir,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    retryDownload,
    openDownloadFile,
    revealDownloadFile,
    removeDownload,
    clearCompletedDownloads,
    chooseDownloadDir,
  } = useContext(BrowserContext);

  const hasFinished = downloads.some((d) => d.status !== 'active' && d.status !== 'paused');

  return (
    <InternalPageShell
      icon={Download}
      title="Downloads"
      subtitle={downloadDir ? `Saving files to ${downloadDir}` : 'Active and completed files'}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={chooseDownloadDir}>
            <Folder size={13} /> Change Folder
          </Button>
          {hasFinished && (
            <Button variant="danger" size="sm" onClick={clearCompletedDownloads}>
              <Trash2 size={13} /> Clear Finished
            </Button>
          )}
        </>
      }
    >
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5 pb-4">
        {downloads.length === 0 ? (
          <EmptyState
            icon={Download}
            title="No downloads yet"
            description="Files you download from websites will appear here with live progress, speed, pause/resume, and Finder actions."
          />
        ) : (
          downloads.map((dl) => (
            <div
              key={dl.id}
              className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col gap-2.5 shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                  {dl.filename}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] shrink-0 font-mono tabular-nums">
                  {dl.totalBytes > 0
                    ? `${formatBytes(dl.receivedBytes)} / ${formatBytes(dl.totalBytes)}`
                    : formatBytes(dl.receivedBytes)}
                </span>
              </div>

              {(dl.status === 'active' || dl.status === 'paused') && (
                <div
                  role="progressbar"
                  aria-valuenow={dl.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 rounded-full bg-[var(--border-color)] overflow-hidden w-full"
                >
                  <div
                    className="h-full transition-all duration-200 rounded-full"
                    style={{
                      width: `${dl.progress}%`,
                      backgroundColor: dl.status === 'active' ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] gap-2">
                <span className="capitalize truncate tabular-nums">
                  {dl.status}
                  {dl.status === 'active' && dl.speedBytesPerSec > 0 ? ` · ${formatBytes(dl.speedBytesPerSec)}/s` : ''}
                  {dl.status === 'active' || dl.status === 'paused' ? ` · ${dl.progress}%` : ''}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {dl.status === 'active' && (
                    <Button variant="icon" size="sm" onClick={() => pauseDownload(dl.id)} aria-label={`Pause ${dl.filename}`} title="Pause">
                      <Pause size={13} />
                    </Button>
                  )}
                  {dl.status === 'paused' && dl.canResume && (
                    <Button variant="icon" size="sm" onClick={() => resumeDownload(dl.id)} aria-label={`Resume ${dl.filename}`} title="Resume">
                      <Play size={13} className="text-[var(--accent)]" />
                    </Button>
                  )}
                  {(dl.status === 'active' || dl.status === 'paused') && (
                    <Button variant="icon" size="sm" onClick={() => cancelDownload(dl.id)} aria-label={`Cancel ${dl.filename}`} title="Cancel" className="hover:text-red-400">
                      <X size={13} />
                    </Button>
                  )}
                  {dl.status === 'completed' && (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => openDownloadFile(dl.id)}>
                        <ExternalLink size={12} /> Open
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => revealDownloadFile(dl.id)}>
                        <FolderOpen size={12} /> Reveal
                      </Button>
                    </>
                  )}
                  {(dl.status === 'cancelled' || dl.status === 'interrupted') && (
                    <Button variant="secondary" size="sm" onClick={() => retryDownload(dl.id)}>
                      <RotateCw size={12} /> Retry
                    </Button>
                  )}
                  <Button
                    variant="icon"
                    size="sm"
                    onClick={() => removeDownload(dl.id)}
                    aria-label={`Remove ${dl.filename} from downloads list`}
                    title="Remove from list"
                    className="hover:text-red-400 hover:bg-red-500/10"
                  >
                    <X size={13} />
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
