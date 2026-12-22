import React, { useContext } from 'react';
import { BookOpen } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function ReadingListPage() {
  const { readingList, settings } = useContext(BrowserContext);

  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <BookOpen size={20} style={{ color: settings.accentColor }} />
          Reading List
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Articles saved for later reading</p>
      </div>
      <div className="space-y-2">
        {readingList && readingList.length > 0 ? (
          readingList.map(item => (
            <div key={item.id} className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">{item.title}</div>
                <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{item.url}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">Reading list is empty.</div>
        )}
      </div>
    </div>
  );
}
