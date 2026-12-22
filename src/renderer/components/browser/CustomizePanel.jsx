import React, { useContext } from 'react';
import { motion } from 'framer-motion';
import { X, Palette, Moon, Sun, Monitor, Check } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import Switch from '../ui/Switch';

const ACCENT_PRESETS = [
  { label: 'Lumen Iris', value: '#8065E8' },
  { label: 'Deep Iris', value: '#5B43D6' },
  { label: 'Ocean', value: '#3B82F6' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Amber', value: '#D97706' },
  { label: 'Rose', value: '#E11D48' },
];

const WALLPAPER_PRESETS = [
  { id: 'none', label: 'None', value: '', textClass: 'text-[var(--text-primary)]' },
  { id: 'w1', label: 'Midnight Iris', value: 'linear-gradient(135deg, #0B0D12 0%, #151428 55%, #1E1938 100%)', textClass: 'text-white' },
  { id: 'w2', label: 'Deep Slate', value: 'linear-gradient(135deg, #0E131B 0%, #17202D 55%, #1F2B3D 100%)', textClass: 'text-white' },
  { id: 'w3', label: 'Twilight', value: 'linear-gradient(135deg, #161124 0%, #271C40 55%, #372554 100%)', textClass: 'text-white' },
  { id: 'w4', label: 'Soft Mist', value: 'linear-gradient(135deg, #EEF2FF 0%, #F3EEFF 55%, #F8F7FC 100%)', textClass: 'text-slate-900' },
];

function Section({ title, children }) {
  return (
    <div className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {title}
      </h3>
      {children}
    </div>
  );
}

function SliderRow({ label, value, min, max, step = 1, onChange, suffix = '' }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs text-[var(--text-primary)]">{label}</span>
        <span className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums">
          {value}{suffix}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full bg-[var(--border-color)] cursor-pointer"
        style={{ accentColor: 'var(--accent)' }}
      />
    </div>
  );
}

export default function CustomizePanel() {
  const { settings, updateSettings, setActiveSidebarId } = useContext(BrowserContext);

  const toggleWidget = (key) => {
    updateSettings({ [key]: !settings[key] });
  };

  const currentMode = settings.themeMode || (settings.darkMode ? 'dark' : 'light');
  const cardOpacityPct = Math.round(
    (Number(settings.transparency ?? 1) >= 0.6 && Number(settings.transparency ?? 1) <= 1
      ? Number(settings.transparency)
      : 1) * 100
  );

  return (
    <motion.aside
      aria-label="Customize Appearance"
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 312, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="h-full w-[312px] shrink-0 bg-[var(--bg-surface)] border-l border-[var(--border-color)] flex flex-col z-20 text-[var(--text-primary)] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-[44px] border-b border-[var(--border-color)] shrink-0">
        <div className="flex items-center gap-2">
          <Palette size={15} aria-hidden="true" className="text-[var(--accent)]" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">Customize Lumen</span>
        </div>
        <button
          type="button"
          aria-label="Close Customize panel"
          onClick={() => setActiveSidebarId(null)}
          className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* Scrollable controls — every control is 100% live-wired */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
        <Section title="Theme Mode">
          <div className="grid grid-cols-3 gap-2">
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
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-[var(--radius-md)] border text-xs font-medium transition-colors ${
                  currentMode === mode
                    ? 'border-[var(--accent)] bg-[var(--bg-active)] text-[var(--accent)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={15} className="mb-1" />
                <span className="text-[11px]">{label}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Accent Color">
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                aria-label={`Select accent color ${preset.label}`}
                title={preset.label}
                onClick={() => updateSettings({ accentColor: preset.value })}
                className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
                  settings.accentColor?.toUpperCase() === preset.value.toUpperCase()
                    ? 'ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--bg-surface)]'
                    : ''
                }`}
                style={{ backgroundColor: preset.value }}
              />
            ))}
            <label
              title="Custom color"
              className="w-7 h-7 rounded-full border border-dashed border-[var(--border-hover)] flex items-center justify-center cursor-pointer overflow-hidden relative"
            >
              <Palette size={12} className="text-[var(--text-secondary)]" />
              <input
                type="color"
                aria-label="Pick custom accent color"
                value={settings.accentColor || '#8065E8'}
                onChange={(e) => updateSettings({ accentColor: e.target.value })}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
          </div>
        </Section>

        <Section title="New Tab Wallpaper">
          <div className="grid grid-cols-2 gap-2">
            {WALLPAPER_PRESETS.map((wp) => {
              const selected = settings.wallpaper === wp.value;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => updateSettings({ wallpaper: wp.value })}
                  aria-pressed={selected}
                  className={`h-11 px-2 rounded-[var(--radius-md)] text-xs font-medium border transition-colors flex items-center justify-center gap-1.5 ${wp.textClass} ${
                    selected
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                      : 'border-[var(--border-color)] hover:border-[var(--border-hover)]'
                  }`}
                  style={{ background: wp.value || 'var(--bg-card)' }}
                >
                  {selected && <Check size={12} />}
                  <span>{wp.label}</span>
                </button>
              );
            })}
          </div>
          <input
            type="text"
            aria-label="Custom wallpaper image URL"
            placeholder="Custom image URL..."
            value={settings.wallpaper.startsWith('linear-gradient') || settings.wallpaper === '' ? '' : settings.wallpaper}
            onChange={(e) => updateSettings({ wallpaper: e.target.value })}
            className="w-full h-8 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </Section>

        <Section title="Surfaces & Shape">
          <SliderRow
            label="Corner Radius"
            value={settings.borderRadius ?? 14}
            min={6}
            max={20}
            step={2}
            suffix="px"
            onChange={(v) => updateSettings({ borderRadius: v })}
          />
          <SliderRow
            label="Card Opacity"
            value={cardOpacityPct}
            min={70}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => updateSettings({ transparency: v / 100 })}
          />
          <SliderRow
            label="Backdrop Blur"
            value={settings.blurAmount ?? 0}
            min={0}
            max={20}
            step={2}
            suffix="px"
            onChange={(v) => updateSettings({ blurAmount: v })}
          />
        </Section>

        <Section title="Layout">
          <SliderRow
            label="Sidebar Width"
            value={Math.min(280, Math.max(220, settings.sidebarWidth || 240))}
            min={220}
            max={280}
            step={4}
            suffix="px"
            onChange={(v) => updateSettings({ sidebarWidth: v })}
          />
          <div className="flex items-center justify-between pt-1">
            <div>
              <span className="text-xs font-medium text-[var(--text-primary)] block">Vertical Tabs</span>
              <span className="text-[11px] text-[var(--text-secondary)]">Move tabs into the sidebar</span>
            </div>
            <Switch
              checked={Boolean(settings.verticalTabs)}
              onChange={(v) => updateSettings({ verticalTabs: v })}
              label="Vertical Tabs"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium text-[var(--text-primary)]">Animations</span>
            <Switch
              checked={settings.animationsEnabled !== false}
              onChange={(v) => updateSettings({ animationsEnabled: v })}
              label="Animations"
            />
          </div>
        </Section>

        <Section title="New Tab Widgets">
          {[
            { key: 'showGreeting', label: 'Greeting' },
            { key: 'showWeather', label: 'Weather Widget' },
            { key: 'showTasks', label: 'Tasks Widget' },
            { key: 'showNotes', label: 'Notes Widget' },
            { key: 'showPomodoro', label: 'Pomodoro Timer' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-primary)]">{item.label}</span>
              <Switch
                checked={Boolean(settings[item.key])}
                onChange={() => toggleWidget(item.key)}
                label={item.label}
              />
            </div>
          ))}
        </Section>
      </div>
    </motion.aside>
  );
}
