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

  const incomplete = tasks.filter(t => !t.completed);
  const done = tasks.filter(t => t.completed);

  return (
    <GlassCard className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">TASKS</h4>
        <span className="text-[9px] bg-[var(--bg-hover)] px-1.5 py-0.5 rounded text-[var(--text-secondary)] border border-[var(--border-color)]">
          {incomplete.length} left
        </span>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-0.5">
        {[...incomplete, ...done].map(t => (
          <div
            key={t.id}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-[var(--bg-hover)] group transition-colors"
          >
            <input
              type="checkbox"
              checked={t.completed}
              onChange={() => toggleTask(t.id)}
              className="w-3.5 h-3.5 shrink-0 cursor-pointer rounded"
              style={{ accentColor: 'var(--accent)' }}
            />
            {editingId === t.id ? (
              <input
                autoFocus
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                onBlur={saveEdit}
                className="flex-1 bg-transparent text-[11px] text-[var(--text-primary)] focus:outline-none border-b border-[var(--border-color)]"
              />
            ) : (
              <span
                className={`flex-1 text-[11px] leading-snug cursor-default ${t.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}
                onDoubleClick={() => !t.completed && startEdit(t)}
              >
                {t.text}
              </span>
            )}
            <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-0.5">
              {!t.completed && editingId !== t.id && (
                <button onClick={() => startEdit(t)} className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                  <Pencil size={10} />
                </button>
              )}
              {editingId === t.id && (
                <button onClick={saveEdit} className="p-0.5 rounded text-green-500">
                  <Check size={10} />
                </button>
              )}
              <button onClick={() => removeTask(t.id)} className="p-0.5 rounded text-[var(--text-muted)] hover:text-red-400">
                <X size={10} />
              </button>
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-full text-[10px] text-[var(--text-muted)] italic text-center">
            No tasks yet.<br/>Add one below.
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--border-color)] shrink-0">
        <input
          ref={inputRef}
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          placeholder="+ Add Task"
          className="flex-1 bg-transparent text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
        />
        {newText.trim() && (
          <button onClick={handleAdd} className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <Plus size={13} />
          </button>
        )}
      </div>
    </GlassCard>
  );
}