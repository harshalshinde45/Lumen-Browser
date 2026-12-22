import React, { useState } from 'react';
import { BookOpen, X, Minus, Plus, Clock, Globe } from 'lucide-react';

const READER_THEMES = {
  dark: {
    bg: '#12121A',
    surface: '#1A1A26',
    text: '#E6E6F0',
    muted: '#9898B0',
    border: 'rgba(255,255,255,0.08)',
  },
  sepia: {
    bg: '#F4ECD8',
    surface: '#EBE1C8',
    text: '#3B2F20',
    muted: '#736148',
    border: 'rgba(59,47,32,0.14)',
  },
  light: {
    bg: '#FFFFFF',
    surface: '#F6F7F9',
    text: '#1A1D24',
    muted: '#64748B',
    border: 'rgba(15,23,42,0.1)',
  },
};

export default function ReaderView({ article, onClose }) {
  const [fontSize, setFontSize] = useState(18);
  const [themeKey, setThemeKey] = useState('dark');
  const palette = READER_THEMES[themeKey] || READER_THEMES.dark;

  if (!article) return null;

  return (
    <div
      className="flex-1 flex flex-col overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      {/* Reader Control Bar */}
      <div
        className="px-6 py-2.5 flex items-center justify-between border-b shrink-0"
        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold">
          <BookOpen size={14} style={{ color: 'var(--accent)' }} />
          <span>Smart Reader</span>
          <span className="text-[11px] font-normal opacity-70 flex items-center gap-1 ml-2">
            <Clock size={11} /> {article.readingTimeMinutes} min read · {article.wordCount} words
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Font size */}
          <div className="flex items-center gap-1 border rounded-lg px-1.5 py-0.5" style={{ borderColor: palette.border }}>
            <button
              onClick={() => setFontSize((s) => Math.max(14, s - 2))}
              title="Decrease text size"
              className="p-1 opacity-75 hover:opacity-100"
            >
              <Minus size={12} />
            </button>
            <span className="text-[11px] font-mono px-1">{fontSize}px</span>
            <button
              onClick={() => setFontSize((s) => Math.min(28, s + 2))}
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
                onClick={() => setThemeKey(key)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold capitalize border transition-all ${
                  themeKey === key ? 'border-[var(--accent)]' : 'opacity-65 hover:opacity-100'
                }`}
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
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 border hover:opacity-90"
            style={{ borderColor: palette.border }}
          >
            <X size={13} /> Exit Reader
          </button>
        </div>
      </div>

      {/* Article Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-10">
        <article className="max-w-2xl mx-auto space-y-5">
          <header className="space-y-2 pb-5 border-b" style={{ borderColor: palette.border }}>
            <div className="text-xs flex items-center gap-2" style={{ color: palette.muted }}>
              <Globe size={12} />
              <span>{article.siteName}</span>
              {article.byline && <span>· {article.byline}</span>}
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight">{article.title}</h1>
          </header>

          {article.blocks.length === 0 ? (
            <p className="text-sm opacity-75">
              This page has minimal article text to extract for Reader Mode.
            </p>
          ) : (
            <div className="space-y-4 leading-relaxed" style={{ fontSize: `${fontSize}px`, lineHeight: 1.75 }}>
              {article.blocks.map((block, idx) => {
                if (block.type === 'h1') {
                  return <h2 key={idx} className="text-2xl font-bold pt-4">{block.text}</h2>;
                }
                if (block.type === 'h2') {
                  return <h2 key={idx} className="text-xl font-bold pt-3">{block.text}</h2>;
                }
                if (block.type === 'h3') {
                  return <h3 key={idx} className="text-lg font-semibold pt-2">{block.text}</h3>;
                }
                if (block.type === 'blockquote') {
                  return (
                    <blockquote
                      key={idx}
                      className="pl-4 border-l-2 italic opacity-85"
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
