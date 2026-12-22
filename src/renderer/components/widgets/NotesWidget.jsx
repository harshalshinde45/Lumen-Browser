import React, { useContext, useState } from 'react';
import { Plus, X, Pencil, Check } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import GlassCard from '../ui/GlassCard';

export default function NotesWidget() {
  const { notes, addNote, removeNote, updateNote } = useContext(BrowserContext);
  const [isAdding, setIsAdding] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');

  const handleAdd = () => {
    if (newContent.trim()) {
      addNote('Quick Note', newContent.trim());
      setNewContent('');
      setIsAdding(false);
    }
  };

  const startEdit = (note) => {
    setEditingId(note.id);
    setEditContent(note.content);
  };

  const saveEdit = () => {
    if (editContent.trim()) updateNote(editingId, { content: editContent.trim() });
    setEditingId(null);
  };

  return (
    <GlassCard className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">NOTES</h4>
        <button
          onClick={() => setIsAdding(true)}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-0.5"
          style={isAdding ? { color: 'var(--accent)' } : {}}
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
        {isAdding && (
          <div className="p-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)]">
            <textarea
              autoFocus
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && e.metaKey) handleAdd(); if (e.key === 'Escape') { setIsAdding(false); setNewContent(''); } }}
              placeholder="Write your note... (⌘+Enter to save)"
              rows={3}
              className="w-full bg-transparent text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none resize-none"
            />
            <div className="flex justify-end gap-1.5 mt-1.5">
              <button onClick={() => { setIsAdding(false); setNewContent(''); }} className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 py-0.5">Cancel</button>
              <button onClick={handleAdd} className="text-[10px] font-medium px-2 py-0.5 rounded bg-[var(--accent)] text-[var(--text-inverse)]">Save</button>
            </div>
          </div>
        )}

        {notes.slice(0, 3).map(n => (
          <div key={n.id} className="p-2.5 rounded-lg bg-[var(--bg-card-hover)] border border-[var(--border-color)] group hover:border-[var(--border-hover)] transition-all">
            <div className="flex items-start justify-between gap-1.5">
              <div className="text-xs font-semibold truncate text-[var(--accent)]">{n.title}</div>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                {editingId === n.id ? (
                  <button onClick={saveEdit} className="p-0.5 rounded text-green-500"><Check size={10} /></button>
                ) : (
                  <button onClick={() => startEdit(n)} className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"><Pencil size={10} /></button>
                )}
                <button onClick={() => removeNote(n.id)} className="p-0.5 rounded text-[var(--text-muted)] hover:text-red-400"><X size={10} /></button>
              </div>
            </div>
            {editingId === n.id ? (
              <textarea
                autoFocus
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onBlur={saveEdit}
                onKeyDown={(e) => { if (e.key === 'Enter' && e.metaKey) saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                rows={2}
                className="w-full mt-1 bg-transparent text-[10px] text-[var(--text-primary)] focus:outline-none resize-none"
              />
            ) : (
              <div className="text-[10px] text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">{n.content}</div>
            )}
          </div>
        ))}

        {notes.length === 0 && !isAdding && (
          <div className="flex-1 flex items-center justify-center text-[10px] text-[var(--text-muted)] italic text-center h-16">
            No notes yet. Click + to add.
          </div>
        )}
      </div>

      {!isAdding && (
        <button
          onClick={() => setIsAdding(true)}
          className="mt-2 pt-2 border-t border-[var(--border-color)] text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus size={12} /> New Note
        </button>
      )}
    </GlassCard>
  );
}