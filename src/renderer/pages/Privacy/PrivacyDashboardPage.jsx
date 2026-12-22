import React, { useContext, useEffect, useState } from 'react';
import { Shield, ShieldCheck, ShieldOff, Cookie, Key, Trash2, Lock, RefreshCw } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import Switch from '../../components/ui/Switch';

export default function PrivacyDashboardPage() {
  const { settings, setActiveSidebarId, updateSettings, privacyStats, setTrackerBlocking } = useContext(BrowserContext);
  const [permissions, setPermissions] = useState([]);
  const [cookieDomains, setCookieDomains] = useState([]);
  const [loadingCookies, setLoadingCookies] = useState(false);

  const loadSecurityDetails = async () => {
    setLoadingCookies(true);
    try {
      const [perms, cookies] = await Promise.all([
        window.lumen?.security?.listPermissions?.() || [],
        window.lumen?.security?.listCookieDomains?.() || [],
      ]);
      setPermissions(perms);
      setCookieDomains(cookies);
    } finally {
      setLoadingCookies(false);
    }
  };

  useEffect(() => {
    void loadSecurityDetails();
  }, []);

  const handleRevokePermission = async (origin, permission) => {
    if (!window.lumen?.security?.revokePermission) return;
    setPermissions(await window.lumen.security.revokePermission(origin, permission));
  };

  const handleClearDomainCookies = async (domain) => {
    if (!window.lumen?.security?.clearDomainCookies) return;
    setCookieDomains(await window.lumen.security.clearDomainCookies(domain));
  };

  const handleClearAllSiteData = async () => {
    if (!window.lumen?.security?.clearAllSiteData) return;
    if (!window.confirm('Clear all cookies, HTTP cache, and site storage for this profile?')) return;
    await window.lumen.security.clearAllSiteData();
    await loadSecurityDetails();
  };

  const stats = privacyStats || {
    enabled: true,
    totalBlocked: 0,
    allowlistedHosts: [],
    recentBlocked: [],
    engineName: 'Ghostery Adblocker Engine',
  };

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Shield size={20} style={{ color: settings.accentColor }} />
            Privacy & Security Dashboard
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Transparent view of active protections, blocked requests, permissions, and site storage
          </p>
        </div>
        <button
          onClick={() => setActiveSidebarId('passwords')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all"
        >
          <Key size={13} /> Password Vault
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pb-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Trackers & Ads Blocked</span>
              {stats.enabled ? <ShieldCheck size={15} className="text-emerald-400" /> : <ShieldOff size={15} className="text-amber-400" />}
            </div>
            <div className="text-2xl font-bold font-mono">{stats.totalBlocked}</div>
            <div className="text-[10px] text-[var(--text-muted)] mt-1">{stats.engineName}</div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Engine Sandboxing</span>
              <Lock size={14} className="text-emerald-400" />
            </div>
            <div className="text-sm font-semibold text-emerald-400 mt-1">Active</div>
            <div className="text-[10px] text-[var(--text-muted)] mt-1">
              contextIsolation · sandbox · no Node.js in web content
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Stored Cookie Domains</span>
              <Cookie size={14} style={{ color: settings.accentColor }} />
            </div>
            <div className="text-2xl font-bold font-mono">{cookieDomains.length}</div>
            <div className="text-[10px] text-[var(--text-muted)] mt-1">Isolated per profile partition</div>
          </div>
        </div>

        {/* Protection Controls */}
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold">Block Trackers & Ads</div>
              <div className="text-[10px] text-[var(--text-muted)]">
                Intercepts known ad and tracking scripts at the network layer. Note: does not hide your IP address or provide full anonymity.
              </div>
            </div>
            <Switch checked={stats.enabled} onChange={(v) => setTrackerBlocking(v)} />
          </div>
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--border-color)]">
            <div>
              <div className="text-xs font-semibold">Clear History on Exit</div>
              <div className="text-[10px] text-[var(--text-muted)]">
                Automatically erase browsing and search history for this profile when Lumen quits.
              </div>
            </div>
            <Switch
              checked={Boolean(settings.clearHistoryOnExit)}
              onChange={(v) => updateSettings({ clearHistoryOnExit: v })}
            />
          </div>
        </div>

        {/* Recently Blocked Requests */}
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Recently Blocked Requests ({stats.recentBlocked.length})
          </div>
          {stats.recentBlocked.length === 0 ? (
            <div className="text-[11px] text-[var(--text-muted)] italic py-2">
              No blocked requests recorded yet in this session.
            </div>
          ) : (
            <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1">
              {stats.recentBlocked.map((item, idx) => (
                <div key={`${item.url}-${idx}`} className="flex items-center justify-between text-[11px] py-1 border-b border-[var(--border-color)] last:border-0 gap-2">
                  <span className="truncate font-mono text-[10px] text-[var(--text-secondary)]">{item.host}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-300 shrink-0">{item.resourceType}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Site Permissions */}
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Site Permissions ({permissions.length})
          </div>
          {permissions.length === 0 ? (
            <div className="text-[11px] text-[var(--text-muted)] italic py-2">
              No saved site permissions. Websites will prompt you before accessing Camera, Mic, Location, or Notifications.
            </div>
          ) : (
            <div className="space-y-1.5">
              {permissions.map((p) => (
                <div key={`${p.origin}-${p.permission}`} className="flex items-center justify-between p-2 rounded-lg bg-[var(--bg-hover)] text-xs">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.origin}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">{p.permission} · <span className={p.decision === 'allow' ? 'text-emerald-400' : 'text-red-400'}>{p.decision}</span></div>
                  </div>
                  <button
                    onClick={() => handleRevokePermission(p.origin, p.permission)}
                    className="px-2 py-1 rounded text-[10px] text-red-400 hover:bg-red-500/15"
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cookies & Site Storage */}
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Cookies & Site Data
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={loadSecurityDetails}
                className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                title="Refresh"
              >
                <RefreshCw size={12} className={loadingCookies ? 'animate-spin' : ''} />
              </button>
              <button
                onClick={handleClearAllSiteData}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium border border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 size={11} /> Clear All Site Data
              </button>
            </div>
          </div>
          {cookieDomains.length === 0 ? (
            <div className="text-[11px] text-[var(--text-muted)] italic py-2">No cookies stored for this profile.</div>
          ) : (
            <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-1">
              {cookieDomains.slice(0, 40).map((c) => (
                <div key={c.domain} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-[var(--bg-hover)] text-xs">
                  <span className="truncate font-mono text-[11px]">{c.domain}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-[var(--text-muted)]">{c.count} cookies</span>
                    <button
                      onClick={() => handleClearDomainCookies(c.domain)}
                      className="text-[10px] text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
