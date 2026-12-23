import React, { useContext, useEffect, useState } from 'react';
import { Shield, ShieldCheck, ShieldOff, Cookie, Key, Trash2, Lock, RefreshCw } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import Switch from '../../components/ui/Switch';

export default function PrivacyDashboardPage() {
  const { settings, setActiveSidebarId, updateSettings, privacyStats, setTrackerBlocking, toggleSiteAllowlist } =
    useContext(BrowserContext);
  const [permissions, setPermissions] = useState([]);
  const [cookieDomains, setCookieDomains] = useState([]);
  const [loadingCookies, setLoadingCookies] = useState(false);
  const [updatingFilters, setUpdatingFilters] = useState(false);

  const handleRefreshFilters = async () => {
    if (!window.lumen?.security?.refreshFilters) return;
    setUpdatingFilters(true);
    try {
      await window.lumen.security.refreshFilters();
    } finally {
      setUpdatingFilters(false);
    }
  };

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
    <InternalPageShell
      icon={Shield}
      title="Privacy & Security Dashboard"
      subtitle="Transparent view of active protections, blocked requests, site permissions, and cookies"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={updatingFilters}
            onClick={() => void handleRefreshFilters()}
          >
            <RefreshCw size={13} className={updatingFilters ? 'animate-spin' : ''} />{' '}
            {updatingFilters ? 'Updating...' : 'Update Filters'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('passwords')}>
            <Key size={13} /> Password Vault
          </Button>
        </div>
      }
    >
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pb-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Trackers &amp; Ads Blocked
              </span>
              {stats.enabled ? (
                <ShieldCheck size={16} aria-hidden="true" className="text-emerald-500" />
              ) : (
                <ShieldOff size={16} aria-hidden="true" className="text-amber-500" />
              )}
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums">{stats.totalBlocked}</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">{stats.engineName}</div>
          </div>

          <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Engine Sandboxing
              </span>
              <Lock size={15} aria-hidden="true" className="text-emerald-500" />
            </div>
            <div className="text-base font-semibold text-emerald-500 mt-1">Active</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              contextIsolation · sandbox · no Node.js in web content
            </div>
          </div>

          <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Stored Cookie Domains
              </span>
              <Cookie size={15} aria-hidden="true" className="text-[var(--accent)]" />
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums">{cookieDomains.length}</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">Isolated per profile partition</div>
          </div>
        </div>

        {/* Protection Controls */}
        <section className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[13px] font-medium">Block Trackers &amp; Ads</div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Intercepts known ad and tracking scripts at the network layer. Note: does not hide your IP address or provide full anonymity.
              </div>
            </div>
            <Switch
              checked={stats.enabled}
              onChange={(v) => setTrackerBlocking(v)}
              label="Block Trackers and Ads"
            />
          </div>
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--border-color)]">
            <div>
              <div className="text-[13px] font-medium">Clear History on Exit</div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Automatically erase browsing and search history for this profile when Lumen quits.
              </div>
            </div>
            <Switch
              checked={Boolean(settings.clearHistoryOnExit)}
              onChange={(v) => updateSettings({ clearHistoryOnExit: v })}
              label="Clear History on Exit"
            />
          </div>
        </section>

        {/* Allowlisted Sites (Shields Paused) */}
        <section className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Allowlisted Sites ({(stats.allowlistedHosts || []).length})
          </h2>
          {(!stats.allowlistedHosts || stats.allowlistedHosts.length === 0) ? (
            <p className="text-xs text-[var(--text-muted)] py-1">
              No sites are exempted. Click the lock icon in the address bar on any website to pause Shield for that host.
            </p>
          ) : (
            <div className="space-y-1.5">
              {stats.allowlistedHosts.map((host) => (
                <div
                  key={host}
                  className="flex items-center justify-between p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] text-xs"
                >
                  <span className="font-mono text-xs truncate">{host}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void toggleSiteAllowlist(host)}
                  >
                    Re-enable Shield
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Blocked Requests */}
        <section className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Recently Blocked Requests ({stats.recentBlocked.length})
          </h2>
          {stats.recentBlocked.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-2">
              No blocked requests recorded yet in this session.
            </p>
          ) : (
            <div className="max-h-44 overflow-y-auto custom-scrollbar divide-y divide-[var(--border-color)]">
              {stats.recentBlocked.map((item, idx) => (
                <div key={`${item.url}-${idx}`} className="flex items-center justify-between text-xs py-1.5 gap-2">
                  <span className="truncate font-mono text-[11px] text-[var(--text-primary)]">{item.host}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-red-500/15 text-red-400 shrink-0">
                    {item.resourceType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Site Permissions */}
        <section className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Site Permissions ({permissions.length})
          </h2>
          {permissions.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-2">
              No saved site permissions. Websites will prompt before accessing Camera, Mic, Location, or Notifications.
            </p>
          ) : (
            <div className="space-y-1.5">
              {permissions.map((p) => (
                <div key={`${p.origin}-${p.permission}`} className="flex items-center justify-between p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] text-xs">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.origin}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {p.permission} ·{' '}
                      <span className={p.decision === 'allow' ? 'text-emerald-500' : 'text-red-400'}>
                        {p.decision}
                      </span>
                    </div>
                  </div>
                  <Button variant="danger" size="sm" onClick={() => void handleRevokePermission(p.origin, p.permission)}>
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Cookies & Site Storage */}
        <section className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Cookies &amp; Site Data
            </h2>
            <div className="flex items-center gap-2">
              <Button variant="icon" size="sm" onClick={() => void loadSecurityDetails()} aria-label="Refresh cookies" title="Refresh">
                <RefreshCw size={13} className={loadingCookies ? 'animate-spin' : ''} />
              </Button>
              <Button variant="danger" size="sm" onClick={() => void handleClearAllSiteData()}>
                <Trash2 size={12} /> Clear All Site Data
              </Button>
            </div>
          </div>
          {cookieDomains.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-2">No cookies stored for this profile.</p>
          ) : (
            <div className="max-h-48 overflow-y-auto custom-scrollbar divide-y divide-[var(--border-color)]">
              {cookieDomains.slice(0, 40).map((c) => (
                <div key={c.domain} className="flex items-center justify-between py-2 px-1 text-xs">
                  <span className="truncate font-mono text-xs">{c.domain}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">{c.count} cookies</span>
                    <button
                      type="button"
                      onClick={() => void handleClearDomainCookies(c.domain)}
                      className="text-xs text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </InternalPageShell>
  );
}
