import React, { useContext, useEffect, useState } from 'react';
import {
  Settings, RotateCcw, Moon, Sun, Monitor, Search, Shield, PanelLeft, Trash2, Info,
  Palette, Sliders, Users, Download, Puzzle, Keyboard, Plus, Lock, Folder, Key, ExternalLink
} from 'lucide-react';
import { BrowserContext, SEARCH_ENGINES } from '../../context/BrowserContext';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import Switch from '../../components/ui/Switch';
import LumenLogo from '../../components/ui/LumenLogo';
import { themes } from '../../data/themes';

const CATEGORIES = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'general', label: 'General', icon: Sliders },
  { id: 'tabs', label: 'Tabs & Workspaces', icon: PanelLeft },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'profiles', label: 'Profiles', icon: Users },
  { id: 'privacy', label: 'Privacy & Security', icon: Shield },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'extensions', label: 'Extensions', icon: Puzzle },
  { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: Keyboard },
  { id: 'about', label: 'About Lumen', icon: Info },
];

const ACCENT_SWATCHES = [
  { label: 'Lumen Iris', value: '#8065E8' },
  { label: 'Deep Iris', value: '#5B43D6' },
  { label: 'Ocean Blue', value: '#3B82F6' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Amber', value: '#D97706' },
  { label: 'Rose', value: '#E11D48' },
];

const SHORTCUTS_LIST = [
  { label: 'Quick Commands & Unified Search', keys: 'Cmd / Ctrl + K' },
  { label: 'Focus Address Bar', keys: 'Cmd / Ctrl + L' },
  { label: 'New Tab / Close Tab', keys: 'Cmd / Ctrl + T / W' },
  { label: 'Reopen Closed Tab', keys: 'Cmd / Ctrl + Shift + T' },
  { label: 'New Window / Private Window', keys: 'Cmd / Ctrl + N / Shift + N' },
  { label: 'Toggle Sidebar', keys: 'Cmd / Ctrl + B' },
  { label: 'Toggle Split View', keys: 'Cmd / Ctrl + Shift + S' },
  { label: 'Toggle Focus Mode', keys: 'Cmd / Ctrl + Shift + F' },
  { label: 'Toggle Smart Reader', keys: 'Cmd / Ctrl + Shift + R' },
  { label: 'Find in Page', keys: 'Cmd / Ctrl + F' },
  { label: 'Bookmark Current Page', keys: 'Cmd / Ctrl + D' },
  { label: 'Zoom In / Out / Reset', keys: 'Cmd / Ctrl + = / - / 0' },
  { label: 'Switch to Tab 1–8 / Last Tab', keys: 'Cmd / Ctrl + 1..9' },
  { label: 'Developer Tools', keys: 'Alt+Cmd+I / Ctrl+Shift+I' },
];

function Card({ title, children }) {
  return (
    <section className="rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-4 shadow-[var(--shadow-sm)]">
      {title && (
        <h2 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider pb-2 border-b border-[var(--border-color)]">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function Row({ label, description, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium text-[var(--text-primary)]">{label}</div>
        {description && <div className="text-xs text-[var(--text-secondary)] mt-0.5">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const {
    settings,
    updateSettings,
    resetSettings,
    setTheme,
    clearBrowsingData,
    privacyStats,
    setTrackerBlocking,
    profiles,
    isPrivate,
    changeProfile,
    createProfile,
    deleteProfile,
    openPrivateWindow,
    downloadDir,
    chooseDownloadDir,
    setActiveSidebarId,
  } = useContext(BrowserContext);

  const [activeCat, setActiveCat] = useState('appearance');
  const [appInfo, setAppInfo] = useState(null);
  const [newProfileName, setNewProfileName] = useState('');

  const currentMode = settings.themeMode || (settings.darkMode ? 'dark' : 'light');
  const cardOpacityPct = Math.round(
    (Number(settings.transparency ?? 1) >= 0.6 && Number(settings.transparency ?? 1) <= 1
      ? Number(settings.transparency)
      : 1) * 100
  );

  useEffect(() => {
    if (!window.lumen?.app?.getInfo) return;
    window.lumen.app.getInfo().then(setAppInfo).catch(() => {});
  }, []);

  const handleCreateProfile = async (e) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    await createProfile(trimmed, trimmed.charAt(0).toUpperCase(), settings.accentColor || '#8065E8');
    setNewProfileName('');
  };

  return (
    <InternalPageShell
      icon={Settings}
      title="Settings"
      subtitle="Configure Lumen Iris appearance, tabs, profiles, privacy, and browser defaults"
      actions={
        <Button variant="secondary" size="sm" onClick={resetSettings}>
          <RotateCcw size={13} /> Reset Defaults
        </Button>
      }
    >
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-5 overflow-hidden">
        {/* Left Settings Category Navigation */}
        <nav
          aria-label="Settings categories"
          className="md:w-52 shrink-0 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto no-scrollbar pb-1"
        >
          {CATEGORIES.map(({ id, label, icon: Icon }) => {
            const active = activeCat === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveCat(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-3 h-8 rounded-[var(--radius-sm)] text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-[var(--bg-active)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Category Content */}
        <div className="flex-1 min-w-0 overflow-y-auto custom-scrollbar space-y-4 pb-6 pr-1">
          {activeCat === 'appearance' && (
            <>
              <Card title="Theme & Identity">
                <Row label="Theme Mode" description="Switch between Lumen Iris Dark, Daylight, or OS System preference">
                  <div className="flex gap-1 bg-[var(--bg-surface)] p-1 rounded-[var(--radius-md)] border border-[var(--border-color)]">
                    {[
                      { mode: 'dark', label: 'Dark', icon: Moon },
                      { mode: 'light', label: 'Light', icon: Sun },
                      { mode: 'system', label: 'System', icon: Monitor },
                    ].map(({ mode, label, icon: Icon }) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateSettings({ themeMode: mode })}
                        aria-pressed={currentMode === mode}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium transition-colors ${
                          currentMode === mode
                            ? 'bg-[var(--bg-active)] text-[var(--accent)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Icon size={13} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </Row>

                <div>
                  <div className="text-[13px] font-medium text-[var(--text-primary)] mb-2">
                    Theme Presets
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {themes.map((t) => {
                      const selected = settings.theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t.id)}
                          aria-pressed={selected}
                          className={`p-2.5 rounded-[var(--radius-md)] border text-left transition-colors ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--bg-active)]'
                              : 'border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)]'
                          }`}
                        >
                          {/* 3-layer real surface swatch preview */}
                          <div
                            className="h-9 rounded-[var(--radius-sm)] border border-black/15 p-1.5 flex items-center justify-between mb-2"
                            style={{ backgroundColor: t.variables['--bg-primary'] }}
                          >
                            <div
                              className="w-2/3 h-full rounded-[3px]"
                              style={{ backgroundColor: t.variables['--bg-card'] }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0"
                              style={{ backgroundColor: t.variables['--accent'] }}
                            />
                          </div>
                          <div className="text-xs font-medium text-[var(--text-primary)] truncate">{t.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Row label="Accent Color" description="Foreground text contrast is calculated automatically for WCAG AA readability">
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        aria-label={`Select accent color ${swatch.label}`}
                        title={swatch.label}
                        onClick={() => updateSettings({ accentColor: swatch.value })}
                        className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${
                          settings.accentColor?.toUpperCase() === swatch.value.toUpperCase()
                            ? 'ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--bg-card)]'
                            : ''
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    ))}
                    <label
                      title="Custom accent color"
                      className="w-6 h-6 rounded-full border border-dashed border-[var(--border-hover)] flex items-center justify-center cursor-pointer relative overflow-hidden"
                    >
                      <Palette size={11} className="text-[var(--text-secondary)]" />
                      <input
                        type="color"
                        aria-label="Pick custom accent color"
                        value={settings.accentColor || '#8065E8'}
                        onChange={(e) => updateSettings({ accentColor: e.target.value })}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </Row>
              </Card>

              <Card title="Surface & Motion">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[var(--text-primary)]">Corner Radius</span>
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">{settings.borderRadius ?? 14}px</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Corner Radius"
                    min={6}
                    max={20}
                    step={2}
                    value={settings.borderRadius ?? 14}
                    onChange={(e) => updateSettings({ borderRadius: Number(e.target.value) })}
                    className="w-full h-1.5 rounded-full bg-[var(--border-color)] cursor-pointer"
                    style={{ accentColor: 'var(--accent)' }}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[var(--text-primary)]">Card Surface Opacity</span>
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">{cardOpacityPct}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Card Surface Opacity"
                    min={70}
                    max={100}
                    step={5}
                    value={cardOpacityPct}
                    onChange={(e) => updateSettings({ transparency: Number(e.target.value) / 100 })}
                    className="w-full h-1.5 rounded-full bg-[var(--border-color)] cursor-pointer"
                    style={{ accentColor: 'var(--accent)' }}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[var(--text-primary)]">Backdrop Blur (when wallpaper is set)</span>
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">{settings.blurAmount ?? 0}px</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Backdrop Blur"
                    min={0}
                    max={20}
                    step={2}
                    value={settings.blurAmount ?? 0}
                    onChange={(e) => updateSettings({ blurAmount: Number(e.target.value) })}
                    className="w-full h-1.5 rounded-full bg-[var(--border-color)] cursor-pointer"
                    style={{ accentColor: 'var(--accent)' }}
                  />
                </div>

                <Row label="Interface Animations" description="Disable to eliminate transitions across both CSS and motion controls">
                  <Switch
                    checked={settings.animationsEnabled !== false}
                    onChange={(v) => updateSettings({ animationsEnabled: v })}
                    label="Interface Animations"
                  />
                </Row>
              </Card>
            </>
          )}

          {activeCat === 'general' && (
            <Card title="Startup & Homepage">
              <Row label="Homepage URL" description="Opened when clicking Home or creating a new tab">
                <input
                  type="text"
                  aria-label="Homepage URL"
                  value={settings.homepage}
                  onChange={(e) => updateSettings({ homepage: e.target.value })}
                  className="w-56 h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </Row>
              {[
                { key: 'showGreeting', label: 'Show New Tab Greeting' },
                { key: 'showWeather', label: 'Show Weather Widget' },
                { key: 'showTasks', label: 'Show Tasks Widget' },
                { key: 'showNotes', label: 'Show Notes Widget' },
                { key: 'showPomodoro', label: 'Show Pomodoro Timer' },
              ].map((item) => (
                <Row key={item.key} label={item.label}>
                  <Switch
                    checked={Boolean(settings[item.key])}
                    onChange={(v) => updateSettings({ [item.key]: v })}
                    label={item.label}
                  />
                </Row>
              ))}
            </Card>
          )}

          {activeCat === 'tabs' && (
            <Card title="Tabs & Sidebar Layout">
              <Row
                label="Tab Layout"
                description="Choose horizontal tabs in the top bar or vertical tabs inside the sidebar"
              >
                <div className="flex gap-1 bg-[var(--bg-surface)] p-1 rounded-[var(--radius-md)] border border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => updateSettings({ verticalTabs: false })}
                    aria-pressed={!settings.verticalTabs}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium ${
                      !settings.verticalTabs ? 'bg-[var(--bg-active)] text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ verticalTabs: true })}
                    aria-pressed={Boolean(settings.verticalTabs)}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium ${
                      settings.verticalTabs ? 'bg-[var(--bg-active)] text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Vertical
                  </button>
                </div>
              </Row>
              <Row label="Collapse Sidebar" description="Keep the sidebar in its compact icon-only rail">
                <Switch
                  checked={Boolean(settings.isSidebarCollapsed)}
                  onChange={(v) => updateSettings({ isSidebarCollapsed: v })}
                  label="Collapse Sidebar"
                />
              </Row>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-[var(--text-primary)]">Expanded Sidebar Width</span>
                  <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                    {Math.min(280, Math.max(220, settings.sidebarWidth || 240))}px
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Expanded Sidebar Width"
                  min={220}
                  max={280}
                  step={4}
                  value={Math.min(280, Math.max(220, settings.sidebarWidth || 240))}
                  onChange={(e) => updateSettings({ sidebarWidth: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full bg-[var(--border-color)] cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </div>
              <Row
                label="Memory Saver (Auto-Suspend Idle Tabs)"
                description="Automatically suspend inactive background tabs to reclaim Chromium RAM"
              >
                <div className="flex gap-1 bg-[var(--bg-surface)] p-1 rounded-[var(--radius-md)] border border-[var(--border-color)]">
                  {[
                    { label: 'Off', value: 0 },
                    { label: '15m', value: 15 },
                    { label: '30m', value: 30 },
                    { label: '60m', value: 60 },
                  ].map((opt) => {
                    const current = settings.autoSuspendMinutes ?? 30;
                    const active = current === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => updateSettings({ autoSuspendMinutes: opt.value })}
                        aria-pressed={active}
                        className={`px-2 py-1 rounded-[var(--radius-sm)] text-xs font-medium ${
                          active ? 'bg-[var(--bg-active)] text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </Row>
              <Row label="Session Management" description="Save or restore complete multi-tab snapshots and inspect live tab memory">
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('snapshots')}>
                    Snapshots
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('monitor')}>
                    Resource Monitor
                  </Button>
                </div>
              </Row>
            </Card>
          )}

          {activeCat === 'search' && (
            <Card title="Search Engine">
              <Row
                label="Default Search Engine"
                description="Used for queries typed in the address bar, New Tab search, and Quick Commands"
              >
                <select
                  aria-label="Default Search Engine"
                  value={settings.searchEngine}
                  onChange={(e) => {
                    const engine = SEARCH_ENGINES.find((se) => se.url === e.target.value);
                    updateSettings({ searchEngine: e.target.value, searchEngineName: engine?.name || 'Google' });
                  }}
                  className="h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                  {SEARCH_ENGINES.map((se) => (
                    <option key={se.url} value={se.url} className="bg-[var(--bg-popover)]">
                      {se.name}
                    </option>
                  ))}
                </select>
              </Row>
            </Card>
          )}

          {activeCat === 'profiles' && (
            <Card title="Browser Profiles (Isolated Sessions & SQLite)">
              {isPrivate ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Profile switching is disabled inside a Private Browsing window.
                </p>
              ) : (
                <>
                  <div className="space-y-2">
                    {profiles.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-[var(--radius-md)] border border-[var(--border-color)] bg-[var(--bg-surface)] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[var(--bg-active)] text-[var(--accent)] flex items-center justify-center text-xs font-semibold shrink-0">
                            {p.avatar || p.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-[var(--text-primary)] flex items-center gap-2">
                              <span className="truncate">{p.name}</span>
                              {p.isActive && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-active)] text-[var(--accent)] text-[11px] font-medium">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                              {p.partition || `persist:lumen-profile-${p.id}`}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!p.isActive && (
                            <Button variant="secondary" size="sm" onClick={() => void changeProfile(p.id)}>
                              Switch
                            </Button>
                          )}
                          {p.id !== 'default' && profiles.length > 1 && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => void deleteProfile(p.id)}
                              aria-label={`Delete profile ${p.name}`}
                            >
                              <Trash2 size={12} />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleCreateProfile} className="flex items-center gap-2 pt-2 border-t border-[var(--border-color)]">
                    <input
                      type="text"
                      aria-label="New profile name"
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      placeholder="New profile name (e.g. Work, Research)..."
                      className="flex-1 h-8 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                    <Button variant="primary" size="sm" type="submit">
                      <Plus size={13} /> Create Profile
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => void openPrivateWindow()}>
                      <Lock size={12} /> Private Window
                    </Button>
                  </form>
                </>
              )}
            </Card>
          )}

          {activeCat === 'privacy' && (
            <Card title="Privacy & Security">
              <Row
                label="Block Trackers & Ads"
                description="Intercept known ad and tracker requests via Ghostery Adblocker"
              >
                <Switch
                  checked={privacyStats?.enabled !== false}
                  onChange={(v) => setTrackerBlocking(v)}
                  label="Block Trackers and Ads"
                />
              </Row>
              <Row
                label="Clear History on Exit"
                description="Erase browsing and search history automatically when Lumen quits"
              >
                <Switch
                  checked={Boolean(settings.clearHistoryOnExit)}
                  onChange={(v) => updateSettings({ clearHistoryOnExit: v })}
                  label="Clear History on Exit"
                />
              </Row>
              <Row
                label="Clear Browsing History Now"
                description="Delete all stored browsing history entries for this profile"
              >
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (window.confirm('Clear all browsing history for this profile?')) {
                      void clearBrowsingData({ history: true });
                    }
                  }}
                >
                  <Trash2 size={13} /> Clear Now
                </Button>
              </Row>
              <Row
                label="Advanced Privacy Tools"
                description="Inspect blocked requests, manage site permissions, cookies, and OS Keychain passwords"
              >
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('privacy')}>
                    <Shield size={13} /> Privacy Dashboard
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('passwords')}>
                    <Key size={13} /> Password Vault
                  </Button>
                </div>
              </Row>
            </Card>
          )}

          {activeCat === 'downloads' && (
            <Card title="Download Location">
              <Row
                label="Default Download Folder"
                description={downloadDir || 'System Downloads directory'}
              >
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={chooseDownloadDir}>
                    <Folder size={13} /> Change Folder
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setActiveSidebarId('downloads')}>
                    <ExternalLink size={13} /> Open Downloads
                  </Button>
                </div>
              </Row>
            </Card>
          )}

          {activeCat === 'extensions' && (
            <Card title="Chromium Extensions">
              <Row
                label="Manage Unpacked Extensions"
                description="Load, enable, disable, inspect permissions, and remove local MV2/MV3 Chromium extensions"
              >
                <Button variant="primary" size="sm" onClick={() => setActiveSidebarId('extensions')}>
                  <Puzzle size={13} /> Open Extensions
                </Button>
              </Row>
            </Card>
          )}

          {activeCat === 'shortcuts' && (
            <Card title="Keyboard Shortcuts">
              <div className="divide-y divide-[var(--border-color)]">
                {SHORTCUTS_LIST.map((s) => (
                  <div key={s.label} className="py-2 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[var(--text-primary)]">{s.label}</span>
                    <kbd className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-color)] font-mono text-[11px] text-[var(--text-secondary)]">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeCat === 'about' && (
            <Card title="About Lumen Browser">
              <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-color)]">
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-active)] text-[var(--accent)] border border-[var(--border-accent)] flex items-center justify-center">
                  <LumenLogo size={20} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">Lumen Browser</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Version {appInfo?.version || '2.0.0'} · Lumen Iris Design System
                  </div>
                </div>
              </div>
              {appInfo && (
                <div className="grid grid-cols-2 gap-y-2 text-xs">
                  <div className="text-[var(--text-secondary)]">Chromium Engine</div>
                  <div className="font-mono text-right">{appInfo.chromeVersion}</div>
                  <div className="text-[var(--text-secondary)]">Electron Runtime</div>
                  <div className="font-mono text-right">{appInfo.electronVersion}</div>
                  <div className="text-[var(--text-secondary)]">Node.js</div>
                  <div className="font-mono text-right">{appInfo.nodeVersion}</div>
                  <div className="text-[var(--text-secondary)]">Platform</div>
                  <div className="font-mono text-right">{appInfo.platform}</div>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </InternalPageShell>
  );
}
