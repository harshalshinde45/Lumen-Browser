import React, { useContext } from 'react';
import { motion } from 'framer-motion';
import { X, Palette, Eye, Moon, Sun, Monitor } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import Switch from '../ui/Switch';

const ACCENT_PRESETS = [
  { label: 'Purple', value: '#7C5CFF' },
  { label: 'Rose', value: '#F43F5E' },
  { label: 'Amber', value: '#F59E0B' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Cyan', value: '#06B6D4' },
  { label: 'Violet', value: '#8B5CF6' }
];

const WALLPAPER_PRESETS = [
  { id: 'none', label: 'None', value: '' },
  { id: 'w1', label: 'Aurora', value: 'linear-gradient(135deg, #0B0813 0%, #140F24 50%, #1a1040 100%)' },
  { id: 'w2', label: 'Sunset', value: 'linear-gradient(135deg, #1a0a2e 0%, #3d1a4e 50%, #6b2d5c 100%)' },
  { id: 'w3', label: 'Ocean', value: 'linear-gradient(135deg, #0a1929 0%, #0d2d4a 50%, #1a3a5c 100%)' },
  { id: 'w4', label: 'Soft Mist', value: 'linear-gradient(135deg, #E0E7FF 0%, #F3E8FF 50%, #FAE8FF 100%)' }
];

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <h4 className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{title}</h4>
      {children}
    </div>
  );
}

function SliderRow({ label, value, min, max, step = 1, onChange, suffix = '' }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] text-[var(--text-secondary)]">{label}</span>
        <span className="text-[10px] text-[var(--text-muted)] font-mono">{value}{suffix}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 rounded-full appearance-none bg-[var(--border-color)] cursor-pointer"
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

  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 320, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="h-full w-[320px] shrink-0 bg-[var(--bg-surface)] border-l border-[var(--border-color)] flex flex-col z-20 text-[var(--text-primary)] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] shrink-0 app-drag">
        <div className="flex items-center gap-2">
          <Palette size={15} style={{ color: 'var(--accent)' }} />
          <span className="text-xs font-bold text-[var(--text-primary)]">Customize Appearance</span>
        </div>
        <button
          onClick={() => setActiveSidebarId(null)}
          className="p-1 rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors app-no-drag"
        >
          <X size={14} />
        </button>
      </div>

      {/* Scrollable content */}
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
                onClick={() => updateSettings({ themeMode: mode })}
                className={`flex flex-col items-center justify-center p-2.5 rounded-lg border text-xs font-medium transition-all ${
                  currentMode === mode
                    ? 'border-[var(--accent)] bg-[var(--bg-card)] text-[var(--accent)] shadow-sm'
                    : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={15} className="mb-1" />
                <span className="text-[10px]">{label}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Accent Color">
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map(preset => (
              <button
                key={preset.value}
                onClick={() => updateSettings({ accentColor: preset.value })}
                className={`w-7 h-7 rounded-full transition-transform hover:scale-110 relative ${
                  settings.accentColor === preset.value ? 'ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--bg-surface)]' : ''
                }`}
                style={{ backgroundColor: preset.value }}
                title={preset.label}
              />
            ))}
            <label className="w-7 h-7 rounded-full border border-dashed border-[var(--border-color)] flex items-center justify-center cursor-pointer overflow-hidden relative">
              <Palette size={12} className="text-[var(--text-muted)]" />
              <input
                type="color"
                value={settings.accentColor}
                onChange={(e) => updateSettings({ accentColor: e.target.value })}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
          </div>
        </Section>

        <Section title="Background Gradient / Wallpaper">
          <div className="grid grid-cols-2 gap-2">
            {WALLPAPER_PRESETS.map(wp => (
              <button
                key={wp.id}
                onClick={() => updateSettings({ wallpaper: wp.value })}
                className={`h-12 rounded-lg text-[10px] font-medium border transition-all ${
                  settings.wallpaper === wp.value
                    ? 'border-[var(--accent)] text-[var(--text-primary)] shadow-sm'
                    : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]'
                }`}
                style={{ background: wp.value || 'var(--bg-card)' }}
              >
                {wp.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Custom wallpaper image URL..."
            value={settings.wallpaper.startsWith('linear-gradient') || settings.wallpaper === '' ? '' : settings.wallpaper}
            onChange={(e) => updateSettings({ wallpaper: e.target.value })}
            className="w-full h-8 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
          />
        </Section>

        <Section title="Glass & Shape">
          <SliderRow label="Blur Amount" value={settings.blurAmount} min={0} max={40} suffix="px"
            onChange={(v) => updateSettings({ blurAmount: v })} />
          <SliderRow label="Glass Transparency" value={Math.round(settings.transparency * 100)} min={0} max={30} suffix="%"
            onChange={(v) => updateSettings({ transparency: v / 100 })} />
          <SliderRow label="Corner Radius" value={settings.borderRadius} min={0} max={28} suffix="px"
            onChange={(v) => updateSettings({ borderRadius: v })} />
        </Section>

        <Section title="Layout">
          <SliderRow label="Sidebar Width" value={settings.sidebarWidth} min={180} max={320} suffix="px"
            onChange={(v) => updateSettings({ sidebarWidth: v })} />
          <div className="flex items-center justify-between pt-1">
            <div>
              <span className="text-[11px] text-[var(--text-secondary)] block">Vertical Tabs</span>
              <span className="text-[9px] text-[var(--text-muted)]">Hide top tab bar &amp; manage tabs in sidebar</span>
            </div>
            <Switch checked={Boolean(settings.verticalTabs)} onChange={(v) => updateSettings({ verticalTabs: v })} />
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[var(--text-secondary)]">Animations</span>
            <Switch checked={settings.animationsEnabled} onChange={(v) => updateSettings({ animationsEnabled: v })} />
          </div>
        </Section>

        <Section title="Widgets & Greeting">
          {[
            { key: 'showGreeting', label: 'Greeting Message' },
            { key: 'showWeather', label: 'Weather Widget' },
            { key: 'showTasks', label: 'Tasks Widget' },
            { key: 'showNotes', label: 'Notes Widget' },
            { key: 'showPomodoro', label: 'Pomodoro Widget' }
          ].map(item => (
            <div key={item.key} className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-secondary)]">{item.label}</span>
              <Switch checked={settings[item.key]} onChange={() => toggleWidget(item.key)} />
            </div>
          ))}
        </Section>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-[var(--border-color)] shrink-0">
        <p className="text-[10px] text-[var(--text-muted)] text-center flex items-center justify-center gap-1.5">
          <Eye size={11} /> Changes apply and save automatically
        </p>
      </div>
    </motion.div>
  );
}
