import React, { useContext, useEffect, useState } from 'react';
import { Settings, RotateCcw, Moon, Sun, Monitor, Search, Shield, PanelLeft, Trash2, Info } from 'lucide-react';
import { BrowserContext, SEARCH_ENGINES } from '../../context/BrowserContext';
import Switch from '../../components/ui/Switch';
import { themes } from '../../data/themes';

function Section({ icon: Icon, title, children }) {
  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-4 space-y-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-2 pb-2 border-b border-[var(--border-color)]">
        <Icon size={14} style={{ color: 'var(--accent)' }} />
        <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">{title}</span>
      </div>
      {children}
    </div>
  );
}

function Row({ label, description, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-[var(--text-primary)]">{label}</div>
        {description && <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings, setTheme, clearBrowsingData, privacyStats, setTrackerBlocking } = useContext(BrowserContext);
  const [appInfo, setAppInfo] = useState(null);
  const currentMode = settings.themeMode || (settings.darkMode ? 'dark' : 'light');

  useEffect(() => {
    if (!window.lumen?.app?.getInfo) return;
    window.lumen.app.getInfo().then(setAppInfo).catch(() => {});
  }, []);

  return (
    <div className="animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 mb-5 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Settings size={20} style={{ color: 'var(--accent)' }} />
            Settings
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Configure your Lumen Browser preferences</p>
        </div>
        <button
          onClick={resetSettings}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all"
        >
          <RotateCcw size={12} /> Reset Defaults
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pb-4">
        {/* Theme & Appearance */}
        <Section icon={Moon} title="Appearance & Themes">
          <Row label="Theme Mode" description="Choose between Dark, Light, or System preference">
            <div className="flex gap-1.5 bg-[var(--bg-input)] p-1 rounded-lg border border-[var(--border-color)]">
              {[
                { mode: 'dark', label: 'Dark', icon: Moon },
                { mode: 'light', label: 'Light', icon: Sun },
                { mode: 'system', label: 'System', icon: Monitor },
              ].map(({ mode, label, icon: Icon }) => (
                <button
                  key={mode}
                  onClick={() => updateSettings({ themeMode: mode })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                    currentMode === mode
                      ? 'bg-[var(--bg-card)] text-[var(--accent)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon size={12} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </Row>

          <div>
            <span className="text-[11px] text-[var(--text-secondary)] block mb-2 font-medium">Preset Theme Profiles</span>
            <div className="grid grid-cols-3 gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`p-2.5 rounded-lg text-[10px] font-medium border transition-all text-left ${settings.theme === t.id ? 'border-[var(--accent)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' : 'border-[var(--border-color)] text-[var(--text-muted)] hover:border-[var(--border-hover)]'}`}
                >
                  <div className="w-full h-6 rounded mb-1.5 border border-[var(--border-color)]" style={{ background: t.variables['--bg-primary'] }} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <Row label="Animations" description="Enable smooth transitions and interface animations">
            <Switch checked={settings.animationsEnabled} onChange={(v) => updateSettings({ animationsEnabled: v })} />
          </Row>
        </Section>

        {/* Search */}
        <Section icon={Search} title="Search & Navigation">
          <Row label="Default Search Engine" description="Used for queries typed in the address bar and new tab search">
            <select
              value={settings.searchEngine}
              onChange={(e) => {
                const engine = SEARCH_ENGINES.find((se) => se.url === e.target.value);
                updateSettings({ searchEngine: e.target.value, searchEngineName: engine?.name || 'Google' });
              }}
              className="bg-[var(--bg-input)] border border-[var(--border-color)] rounded-lg px-2 py-1.5 text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {SEARCH_ENGINES.map((se) => (
                <option key={se.url} value={se.url} className="bg-[var(--bg-popover)] text-[var(--text-primary)]">{se.name}</option>
              ))}
            </select>
          </Row>
          <Row label="Homepage" description="Page opened when clicking Home or creating a new tab">
            <input
              type="text"
              value={settings.homepage}
              onChange={(e) => updateSettings({ homepage: e.target.value })}
              className="w-48 h-7 px-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </Row>
        </Section>

        {/* Privacy & Data */}
        <Section icon={Shield} title="Privacy & Security">
          <Row label="Block Trackers & Ads" description="Intercept known ad and tracker requests using Ghostery Adblocker">
            <Switch checked={privacyStats?.enabled !== false} onChange={(v) => setTrackerBlocking(v)} />
          </Row>
          <Row label="Clear History on Exit" description="Erase browsing and search history automatically when Lumen quits">
            <Switch checked={Boolean(settings.clearHistoryOnExit)} onChange={(v) => updateSettings({ clearHistoryOnExit: v })} />
          </Row>
          <Row label="Clear Browsing History" description="Delete all recorded browsing history entries immediately">
            <button
              onClick={() => { if (window.confirm('Clear all browsing history?')) clearBrowsingData({ history: true }); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-all"
            >
              <Trash2 size={12} /> Clear Now
            </button>
          </Row>
        </Section>

        {/* Sidebar */}
        <Section icon={PanelLeft} title="Sidebar Preferences">
          <Row label="Collapse Sidebar" description="Show icons-only compact sidebar">
            <Switch checked={settings.isSidebarCollapsed} onChange={(v) => updateSettings({ isSidebarCollapsed: v })} />
          </Row>
          <div>
            <div className="flex justify-between mb-1.5">
              <span className="text-[11px] text-[var(--text-secondary)]">Sidebar Width</span>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">{settings.sidebarWidth}px</span>
            </div>
            <input
              type="range" min={180} max={320} step={4}
              value={settings.sidebarWidth}
              onChange={(e) => updateSettings({ sidebarWidth: Number(e.target.value) })}
              className="w-full h-1 rounded-full appearance-none bg-[var(--border-color)] cursor-pointer"
              style={{ accentColor: 'var(--accent)' }}
            />
          </div>
        </Section>

        {/* Runtime Info */}
        {appInfo && (
          <Section icon={Info} title="Browser Engine">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="text-[var(--text-muted)]">Lumen Version</div>
              <div className="font-mono text-right">{appInfo.version}</div>
              <div className="text-[var(--text-muted)]">Chromium</div>
              <div className="font-mono text-right">{appInfo.chromeVersion}</div>
              <div className="text-[var(--text-muted)]">Electron</div>
              <div className="font-mono text-right">{appInfo.electronVersion}</div>
              <div className="text-[var(--text-muted)]">Platform</div>
              <div className="font-mono text-right">{appInfo.platform}</div>
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
