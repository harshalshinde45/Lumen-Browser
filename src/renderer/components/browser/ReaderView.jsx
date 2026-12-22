import React, { useState, useMemo } from 'react';
import { BookOpen, X, Minus, Plus, Clock, Globe } from 'lucide-react';

const READER_THEMES = {
  dark: {
    bg: '#0B0D12',
    surface: '#11141C',
    text: '#F4F3F8',
    muted: '#A5A3B2',
    border: 'rgba(255,255,255,0.08)',
  },
  sepia: {
    bg: '#F4ECD8',
    surface: '#EBE1C8',
    text: '#342A1D',
    muted: '#6B5A42',
    border: 'rgba(52,42,29,0.14)',
  },
  light: {
    bg: '#F5F6F8',
    surface: '#FFFFFF',
    text: '#181720',
    muted: '#5F5D6B',
    border: 'rgba(24,23,32,0.1)',
  },
};

const WIDTH_MAP = {
  narrow: 'max-w-xl',
  medium: 'max-w-2xl',
  wide: 'max-w-3xl',
};

export default function ReaderView({ article, onClose }) {
  const [fontSize, setFontSize] = useState(18);
  const [themeKey, setThemeKey] = useState('dark');
  const [fontStyle, setFontStyle] = useState('sans');
  const [widthKey, setWidthKey] = useState('medium');
  const palette = READER_THEMES[themeKey] || READER_THEMES.dark;

  // Deduplicate leading H1 when it matches article.title
  const cleanBlocks = useMemo(() => {
    if (!article?.blocks) return [];
    const normalizedTitle = (article.title || '').trim().toLowerCase();
    return article.blocks.filter((block, idx) => {
      if (idx === 0 && block.type === 'h1' && block.text.trim().toLowerCase() === normalizedTitle) {
        return false;
      }
      return true;
    });
  }, [article]);

  if (!article) return null;

  return (
    <div
      className="flex-1 flex flex-col overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      {/* Reader Control Bar */}
      <div
        className="px-5 py-2 flex flex-wrap items-center justify-between gap-3 border-b shrink-0"
        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold">
          <BookOpen size={14} aria-hidden="true" style={{ color: 'var(--accent)' }} />
          <span>Smart Reader</span>
          <span className="text-xs font-normal flex items-center gap-1 ml-2 tabular-nums" style={{ color: palette.muted }}>
            <Clock size={12} aria-hidden="true" /> {article.readingTimeMinutes} min read · {article.wordCount} words
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Font family */}
          <div className="flex items-center rounded-[var(--radius-sm)] border p-0.5" style={{ borderColor: palette.border }}>
            {(['sans', 'serif']).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFontStyle(f)}
                aria-pressed={fontStyle === f}
                className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium capitalize ${
                  fontStyle === f ? 'bg-[var(--bg-active)] text-[var(--accent)]' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Column width */}
          <div className="hidden sm:flex items-center rounded-[var(--radius-sm)] border p-0.5" style={{ borderColor: palette.border }}>
            {(['narrow', 'medium', 'wide']).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWidthKey(w)}
                aria-pressed={widthKey === w}
                className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium capitalize ${
                  widthKey === w ? 'bg-[var(--bg-active)] text-[var(--accent)]' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          {/* Font size */}
          <div className="flex items-center gap-1 border rounded-[var(--radius-sm)] px-1 py-0.5" style={{ borderColor: palette.border }}>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(14, s - 2))}
              aria-label="Decrease text size"
              title="Decrease text size"
              className="p-1 opacity-75 hover:opacity-100"
            >
              <Minus size={12} />
            </button>
            <span className="text-[11px] font-mono tabular-nums px-1">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(28, s + 2))}
              aria-label="Increase text size"
              title="Increase text size"
              className="p-1 opacity-75 hover:opacity-100"
            >
              <Plus size={12} />
            </button>
          </div>

          {/* Reading theme */}
          <div className="flex items-center gap-1">
            {(['dark', 'sepia', 'light']).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setThemeKey(key)}
                aria-pressed={themeKey === key}
                className="px-2 py-1 rounded-[var(--radius-sm)] text-[11px] font-medium capitalize border transition-all"
                style={{
                  backgroundColor: READER_THEMES[key].bg,
                  color: READER_THEMES[key].text,
                  borderColor: themeKey === key ? 'var(--accent)' : palette.border,
                }}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Smart Reader"
            className="px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium flex items-center gap-1 border hover:opacity-90"
            style={{ borderColor: palette.border }}
          >
            <X size={13} /> Exit Reader
          </button>
        </div>
      </div>

      {/* Article Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-10">
        <article
          className={`${WIDTH_MAP[widthKey] || WIDTH_MAP.medium} mx-auto space-y-5`}
          style={{
            fontFamily:
              fontStyle === 'serif'
                ? 'Georgia, "Iowan Old Style", Cambria, "Times New Roman", serif'
                : 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
          }}
        >
          <header className="space-y-2 pb-5 border-b" style={{ borderColor: palette.border }}>
            <div className="text-xs flex items-center gap-2" style={{ color: palette.muted }}>
              <Globe size={12} aria-hidden="true" />
              <span>{article.siteName}</span>
              {article.byline && <span>· {article.byline}</span>}
            </div>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight">{article.title}</h1>
          </header>

          {cleanBlocks.length === 0 ? (
            <p className="text-sm opacity-75">
              This page has minimal structured article text to extract for Smart Reader.
            </p>
          ) : (
            <div className="space-y-4 leading-relaxed" style={{ fontSize: `${fontSize}px`, lineHeight: 1.78 }}>
              {cleanBlocks.map((block, idx) => {
                if (block.type === 'h1') {
                  return <h2 key={idx} className="text-2xl font-semibold pt-4">{block.text}</h2>;
                }
                if (block.type === 'h2') {
                  return <h2 key={idx} className="text-xl font-semibold pt-3">{block.text}</h2>;
                }
                if (block.type === 'h3') {
                  return <h3 key={idx} className="text-lg font-semibold pt-2">{block.text}</h3>;
                }
                if (block.type === 'blockquote') {
                  return (
                    <blockquote
                      key={idx}
                      className="pl-4 border-l-2 italic opacity-90"
                      style={{ borderColor: 'var(--accent)' }}
                    >
                      {block.text}
                    </blockquote>
                  );
                }
                if (block.type === 'li') {
                  return (
                    <div key={idx} className="flex gap-2.5 pl-2">
                      <span style={{ color: 'var(--accent)' }}>•</span>
                      <span>{block.text}</span>
                    </div>
                  );
                }
                return <p key={idx}>{block.text}</p>;
              })}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
