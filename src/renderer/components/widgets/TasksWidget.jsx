import React, { useContext, useState, useRef } from 'react';
import { Plus, X, Pencil, Check } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import GlassCard from '../ui/GlassCard';

export default function TasksWidget() {
  const { tasks, addTask, toggleTask, removeTask, editTask } = useContext(BrowserContext);
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const inputRef = useRef(null);

  const handleAdd = () => {
    if (newText.trim()) {
      addTask(newText.trim());
      setNewText('');
    }
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setEditText(task.text);
  };

  const saveEdit = () => {
    if (editText.trim()) editTask(editingId, editText.trim());
    setEditingId(null);
  };

  const incomplete = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  return (
    <GlassCard className="p-4 h-full min-h-[210px] flex flex-col">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <h3 className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
          Tasks
        </h3>
        <span className="text-[11px] bg-[var(--bg-hover)] px-2 py-0.5 rounded-[var(--radius-sm)] text-[var(--text-secondary)] tabular-nums">
          {incomplete.length} left
        </span>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-0.5 max-h-[140px]">
        {[...incomplete, ...done].map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 p-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)] group transition-colors"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={t.completed}
              aria-label={`Mark "${t.text}" as ${t.completed ? 'incomplete' : 'complete'}`}
              onClick={() => toggleTask(t.id)}
              className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                t.completed
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-on-accent)]'
                  : 'bg-[var(--bg-input)] border-[var(--border-hover)] hover:border-[var(--accent)]'
              }`}
            >
              {t.completed && <Check size={11} strokeWidth={2.5} />}
            </button>

            {editingId === t.id ? (
              <input
                autoFocus
                aria-label="Edit task text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') setEditingId(null);
                }}
                onBlur={saveEdit}
                className="flex-1 min-w-0 bg-transparent text-xs text-[var(--text-primary)] focus:outline-none border-b border-[var(--accent)]"
              />
            ) : (
              <span
                className={`flex-1 min-w-0 text-xs leading-snug truncate ${
                  t.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                }`}
                onDoubleClick={() => !t.completed && startEdit(t)}
              >
                {t.text}
              </span>
            )}

            <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity gap-0.5 shrink-0">
              {!t.completed && editingId !== t.id && (
                <button
                  type="button"
                  aria-label={`Edit task ${t.text}`}
                  onClick={() => startEdit(t)}
                  className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Pencil size={11} />
                </button>
              )}
              {editingId === t.id && (
                <button
                  type="button"
                  aria-label="Save task"
                  onClick={saveEdit}
                  className="p-1 rounded text-emerald-500"
                >
                  <Check size={11} />
                </button>
              )}
              <button
                type="button"
                aria-label={`Delete task ${t.text}`}
                onClick={() => removeTask(t.id)}
                className="p-1 rounded text-[var(--text-muted)] hover:text-red-400"
              >
                <X size={11} />
              </button>
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="flex items-center justify-center py-6 text-xs text-[var(--text-muted)] text-center">
            No tasks yet. Add one below.
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--border-color)] shrink-0">
        <input
          ref={inputRef}
          type="text"
          aria-label="Add a new task"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          placeholder="+ Add task..."
          className="flex-1 min-w-0 bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
        />
        {newText.trim() && (
          <button
            type="button"
            aria-label="Submit new task"
            onClick={handleAdd}
            className="p-1 rounded-[var(--radius-sm)] text-[var(--accent)] hover:bg-[var(--bg-hover)]"
          >
            <Plus size={14} />
          </button>
        )}
      </div>
    </GlassCard>
  );
}
