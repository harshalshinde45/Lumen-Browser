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
    <GlassCard className="p-4 h-full min-h-[210px] flex flex-col">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <h3 className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
          Notes {notes.length > 0 ? `(${notes.length})` : ''}
        </h3>
        <button
          type="button"
          aria-label="Create new note"
          onClick={() => setIsAdding(true)}
          className="p-1 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          style={isAdding ? { color: 'var(--accent)' } : undefined}
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-0.5 max-h-[140px]">
        {isAdding && (
          <div className="p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--accent)]">
            <textarea
              autoFocus
              aria-label="New note content"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAdd();
                if (e.key === 'Escape') {
                  setIsAdding(false);
                  setNewContent('');
                }
              }}
              placeholder="Write a note... (Cmd/Ctrl+Enter to save)"
              rows={3}
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none resize-none"
            />
            <div className="flex justify-end gap-1.5 mt-1.5">
              <button
                type="button"
                onClick={() => { setIsAdding(false); setNewContent(''); }}
                className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-0.5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAdd}
                className="text-[11px] font-medium px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--text-on-accent)]"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {notes.map((n) => (
          <div
            key={n.id}
            className="p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-color)] group hover:border-[var(--border-hover)] transition-colors"
          >
            <div className="flex items-start justify-between gap-1.5">
              <div className="text-xs font-medium truncate text-[var(--accent)]">{n.title}</div>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                {editingId === n.id ? (
                  <button type="button" aria-label="Save note" onClick={saveEdit} className="p-0.5 rounded text-emerald-500">
                    <Check size={11} />
                  </button>
                ) : (
                  <button type="button" aria-label="Edit note" onClick={() => startEdit(n)} className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                    <Pencil size={11} />
                  </button>
                )}
                <button type="button" aria-label="Delete note" onClick={() => removeNote(n.id)} className="p-0.5 rounded text-[var(--text-muted)] hover:text-red-400">
                  <X size={11} />
                </button>
              </div>
            </div>
            {editingId === n.id ? (
              <textarea
                autoFocus
                aria-label="Edit note content"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onBlur={saveEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveEdit();
                  if (e.key === 'Escape') setEditingId(null);
                }}
                rows={2}
                className="w-full mt-1 bg-transparent text-xs text-[var(--text-primary)] focus:outline-none resize-none"
              />
            ) : (
              <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                {n.content}
              </p>
            )}
          </div>
        ))}

        {notes.length === 0 && !isAdding && (
          <div className="flex items-center justify-center py-6 text-xs text-[var(--text-muted)] text-center">
            No notes yet. Click + to add.
          </div>
        )}
      </div>

      {!isAdding && (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="mt-2 pt-2 border-t border-[var(--border-color)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus size={12} /> New Note
        </button>
      )}
    </GlassCard>
  );
}
