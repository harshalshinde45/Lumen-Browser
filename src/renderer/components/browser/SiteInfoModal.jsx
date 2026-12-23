import React, { useContext, useEffect, useState, useCallback } from 'react';
import { Lock, Unlock, Shield, Cookie, Trash2, X, ExternalLink } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import Switch from '../ui/Switch';
import Button from '../ui/Button';

export default function SiteInfoModal({ isOpen, onClose, url }) {
  const { privacyStats, toggleSiteAllowlist, setActiveSidebarId } = useContext(BrowserContext);
  const [cookieCount, setCookieCount] = useState(0);
  const [sitePermissions, setSitePermissions] = useState([]);
  const [clearing, setClearing] = useState(false);

  const parsed = (() => {
    try {
      const u = new URL(url || '');
      return {
        valid: u.protocol === 'https:' || u.protocol === 'http:',
        protocol: u.protocol,
        hostname: u.hostname,
        origin: u.origin,
      };
    } catch {
      return { valid: false, protocol: '', hostname: '', origin: '' };
    }
  })();

  const loadSiteDetails = useCallback(async () => {
    if (!isOpen || !parsed.valid) return;
    try {
      const [cookies, perms] = await Promise.all([
        window.lumen?.security?.listCookieDomains?.() || [],
        window.lumen?.security?.listPermissions?.() || [],
      ]);
      const host = parsed.hostname.toLowerCase();
      const matchingCookies = cookies
        .filter((c) => {
          const d = c.domain.replace(/^\./, '').toLowerCase();
          return host === d || host.endsWith(`.${d}`);
        })
        .reduce((sum, c) => sum + (c.count || 0), 0);
      setCookieCount(matchingCookies);
      setSitePermissions(perms.filter((p) => p.origin === parsed.origin));
    } catch {
      setCookieCount(0);
      setSitePermissions([]);
    }
  }, [isOpen, parsed.valid, parsed.hostname, parsed.origin]);

  useEffect(() => {
    void loadSiteDetails();
  }, [loadSiteDetails]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !parsed.valid) return null;

  const isHttps = parsed.protocol === 'https:';
  const allowlisted = (privacyStats?.allowlistedHosts || []).includes(parsed.hostname.toLowerCase());
  const shieldActiveForSite = Boolean(privacyStats?.enabled) && !allowlisted;

  const handleClearCookies = async () => {
    if (!window.lumen?.security?.clearDomainCookies) return;
    setClearing(true);
    try {
      await window.lumen.security.clearDomainCookies(parsed.hostname);
      await loadSiteDetails();
    } finally {
      setClearing(false);
    }
  };

  const handleRevokePermission = async (permission) => {
    if (!window.lumen?.security?.revokePermission) return;
    await window.lumen.security.revokePermission(parsed.origin, permission);
    await loadSiteDetails();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Site security information for ${parsed.hostname}`}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--border-hover)] bg-[var(--bg-popover)] shadow-[var(--shadow-popover)] overflow-hidden text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-color)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${
                isHttps ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {isHttps ? <Lock size={15} /> : <Unlock size={15} />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{parsed.hostname}</div>
              <div className={`text-[11px] font-medium ${isHttps ? 'text-emerald-500' : 'text-amber-500'}`}>
                {isHttps ? 'Connection is secure (HTTPS)' : 'Not secure (HTTP)'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close site info"
            className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5 text-xs">
          {/* Per-site Privacy Shield toggle */}
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Shield
                size={15}
                aria-hidden="true"
                className={shieldActiveForSite ? 'text-emerald-500 mt-0.5 shrink-0' : 'text-[var(--text-muted)] mt-0.5 shrink-0'}
              />
              <div className="min-w-0">
                <div className="font-medium text-[var(--text-primary)]">Lumen Shield for this site</div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {!privacyStats?.enabled
                    ? 'Global tracker blocking is turned off'
                    : allowlisted
                    ? 'Paused on this site (allowlisted)'
                    : 'Blocking trackers & ads on this site'}
                </div>
              </div>
            </div>
            <Switch
              checked={shieldActiveForSite}
              disabled={!privacyStats?.enabled}
              onChange={() => void toggleSiteAllowlist(parsed.hostname)}
              label={`Toggle Lumen Shield for ${parsed.hostname}`}
            />
          </div>

          {/* Site Cookies */}
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Cookie size={15} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
              <div>
                <div className="font-medium text-[var(--text-primary)]">Cookies in use</div>
                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {cookieCount} cookie{cookieCount === 1 ? '' : 's'} stored for {parsed.hostname}
                </div>
              </div>
            </div>
            <Button
              variant="danger"
              size="sm"
              disabled={clearing || cookieCount === 0}
              onClick={() => void handleClearCookies()}
            >
              <Trash2 size={12} /> Clear
            </Button>
          </div>

          {/* Site Permissions */}
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-card)] border border-[var(--border-color)] space-y-2">
            <div className="font-medium text-[var(--text-primary)]">
              Site Permissions ({sitePermissions.length})
            </div>
            {sitePermissions.length === 0 ? (
              <div className="text-[11px] text-[var(--text-secondary)]">
                No custom permissions saved. Lumen will ask before granting Camera, Mic, or Location.
              </div>
            ) : (
              <div className="space-y-1.5">
                {sitePermissions.map((p) => (
                  <div key={p.permission} className="flex items-center justify-between gap-2 text-[11px]">
                    <span>
                      {p.permission} ·{' '}
                      <span className={p.decision === 'allow' ? 'text-emerald-500' : 'text-red-400'}>
                        {p.decision}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRevokePermission(p.permission)}
                      className="text-red-400 hover:underline"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[var(--border-color)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              setActiveSidebarId('privacy');
            }}
            className="text-xs text-[var(--accent)] hover:underline flex items-center gap-1"
          >
            Open Privacy Dashboard <ExternalLink size={11} />
          </button>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
