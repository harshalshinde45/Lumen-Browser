import React, { useContext } from 'react';
import {
  Download, X, Pause, Play, RotateCw, FolderOpen, ExternalLink, Trash2, Folder
} from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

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
    settings,
  } = useContext(BrowserContext);

  const hasFinished = downloads.some((d) => d.status !== 'active' && d.status !== 'paused');

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Download size={20} style={{ color: settings.accentColor }} />
            Downloads
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate" title={downloadDir}>
            {downloadDir ? `Saving to: ${downloadDir}` : 'Active and completed files'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={chooseDownloadDir}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all"
          >
            <Folder size={12} /> Change Folder
          </button>
          {hasFinished && (
            <button
              onClick={clearCompletedDownloads}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all"
            >
              <Trash2 size={12} /> Clear Finished
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5">
        {downloads.length === 0 ? (
          <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">
            No downloads yet. Files downloaded from websites will appear here with live progress.
          </div>
        ) : (
          downloads.map((dl) => (
            <div
              key={dl.id}
              className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col gap-2 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[var(--text-primary)] truncate">{dl.filename}</span>
                <span className="text-[var(--text-muted)] shrink-0 font-mono text-[10px]">
                  {dl.totalBytes > 0
                    ? `${formatBytes(dl.receivedBytes)} / ${formatBytes(dl.totalBytes)}`
                    : formatBytes(dl.receivedBytes)}
                </span>
              </div>

              {(dl.status === 'active' || dl.status === 'paused') && (
                <div className="h-1.5 rounded-full bg-[var(--border-color)] overflow-hidden w-full">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${dl.progress}%`,
                      backgroundColor: dl.status === 'active' ? settings.accentColor : 'var(--text-muted)',
                    }}
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] gap-2">
                <span className="capitalize truncate">
                  {dl.status}
                  {dl.status === 'active' && dl.speedBytesPerSec > 0 ? ` · ${formatBytes(dl.speedBytesPerSec)}/s` : ''}
                  {dl.status === 'active' || dl.status === 'paused' ? ` · ${dl.progress}%` : ''}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {dl.status === 'active' && (
                    <button
                      onClick={() => pauseDownload(dl.id)}
                      title="Pause"
                      className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Pause size={12} />
                    </button>
                  )}
                  {dl.status === 'paused' && dl.canResume && (
                    <button
                      onClick={() => resumeDownload(dl.id)}
                      title="Resume"
                      className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--accent)]"
                    >
                      <Play size={12} />
                    </button>
                  )}
                  {(dl.status === 'active' || dl.status === 'paused') && (
                    <button
                      onClick={() => cancelDownload(dl.id)}
                      title="Cancel"
                      className="p-1.5 rounded hover:bg-red-500/15 text-[var(--text-muted)] hover:text-red-400"
                    >
                      <X size={12} />
                    </button>
                  )}
                  {dl.status === 'completed' && (
                    <>
                      <button
                        onClick={() => openDownloadFile(dl.id)}
                        title="Open File"
                        className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <ExternalLink size={12} />
                      </button>
                      <button
                        onClick={() => revealDownloadFile(dl.id)}
                        title="Reveal in Finder"
                        className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <FolderOpen size={12} />
                      </button>
                    </>
                  )}
                  {(dl.status === 'cancelled' || dl.status === 'interrupted') && (
                    <button
                      onClick={() => retryDownload(dl.id)}
                      title="Retry Download"
                      className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--accent)]"
                    >
                      <RotateCw size={12} />
                    </button>
                  )}
                  <button
                    onClick={() => removeDownload(dl.id)}
                    title="Remove from list"
                    className="p-1.5 rounded hover:bg-red-500/15 text-[var(--text-muted)] hover:text-red-400"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
