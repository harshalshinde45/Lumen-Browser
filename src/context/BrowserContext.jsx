import React, { createContext, useState, useEffect } from 'react';
import { 
  downloadsData, 
  historyData, 
  bookmarksData, 
  passwordsData, 
  extensionsData, 
  readingListData,
  tasksData,
  notesData,
  profilesData
} from '../data/mockData';

export const BrowserContext = createContext(null);

export function BrowserProvider({ children }) {
  // Navigation & Shell States
  const [activeSidebarId, setActiveSidebarId] = useState('home');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAIPanelOpen, setIsAIPanelOpen] = useState(false);
  const [isCommandBarOpen, setIsCommandBarOpen] = useState(false);
  
  // Custom Controls
  const [voiceSearchActive, setVoiceSearchActive] = useState(false);
  const [readerModeActive, setReaderModeActive] = useState(false);
  
  // Data Collections
  const [profiles, setProfiles] = useState(profilesData);
  const [downloads, setDownloads] = useState(downloadsData);
  const [history, setHistory] = useState(historyData);
  const [bookmarks, setBookmarks] = useState(bookmarksData);
  const [passwords, setPasswords] = useState(passwordsData);
  const [extensions, setExtensions] = useState(extensionsData);
  const [readingList, setReadingList] = useState(readingListData);
  const [tasks, setTasks] = useState(tasksData);
  const [notes, setNotes] = useState(notesData);

  const activeProfile = profiles.find(p => p.isActive) || profiles[0];

  // Global key bindings helper (e.g. Cmd+K or Ctrl+K for search command bar)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandBarOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Simulating active downloads progress incrementally
  useEffect(() => {
    const interval = setInterval(() => {
      setDownloads(prevDownloads => 
        prevDownloads.map(dl => {
          if (dl.status === 'active') {
            const nextProgress = dl.progress + Math.floor(Math.random() * 8) + 2;
            const isCompleted = nextProgress >= 100;
            return {
              ...dl,
              progress: isCompleted ? 100 : nextProgress,
              status: isCompleted ? 'completed' : 'active',
              speed: isCompleted ? '0 KB/s' : `${(Math.random() * 2 + 3).toFixed(1)} MB/s`
            };
          }
          return dl;
        })
      );
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  // Core Actions
  const changeProfile = (profileId) => {
    setProfiles(prev => prev.map(p => ({
      ...p,
      isActive: p.id === profileId
    })));
  };

  const addBookmark = (bookmark) => {
    setBookmarks(prev => [
      { id: `bm-${Date.now()}`, ...bookmark },
      ...prev
    ]);
  };

  const removeBookmark = (id) => {
    setBookmarks(prev => prev.filter(bm => bm.id !== id));
  };

  const addHistoryEntry = (entry) => {
    setHistory(prev => [
      { id: `hist-${Date.now()}`, visitedAt: new Date().toISOString(), ...entry },
      ...prev
    ]);
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const toggleExtension = (id) => {
    setExtensions(prev => prev.map(ext => {
      if (ext.id === id) {
        return { ...ext, enabled: !ext.enabled };
      }
      return ext;
    }));
  };

  const toggleTask = (id) => {
    setTasks(prev => prev.map(task => {
      if (task.id === id) {
        return { ...task, completed: !task.completed };
      }
      return task;
    }));
  };

  const addTask = (text, category = 'General', priority = 'medium') => {
    setTasks(prev => [
      ...prev,
      { id: `task-${Date.now()}`, text, completed: false, category, priority }
    ]);
  };

  const removeTask = (id) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const addNote = (title, content, category = 'General') => {
    setNotes(prev => [
      { id: `note-${Date.now()}`, title, content, category, updatedAt: new Date().toISOString() },
      ...prev
    ]);
  };

  const updateNote = (id, updates) => {
    setNotes(prev => prev.map(note => {
      if (note.id === id) {
        return { ...note, ...updates, updatedAt: new Date().toISOString() };
      }
      return note;
    }));
  };

  const removeNote = (id) => {
    setNotes(prev => prev.filter(note => note.id !== id));
  };

  const triggerDownload = (filename, size, url) => {
    setDownloads(prev => [
      {
        id: `dl-${Date.now()}`,
        filename,
        size,
        progress: 0,
        speed: '1.2 MB/s',
        status: 'active',
        url,
        addedAt: new Date().toISOString(),
        category: 'application'
      },
      ...prev
    ]);
    setActiveSidebarId('downloads');
  };

  return (
    <BrowserContext.Provider value={{
      activeSidebarId,
      setActiveSidebarId,
      isSidebarCollapsed,
      setIsSidebarCollapsed,
      isAIPanelOpen,
      setIsAIPanelOpen,
      isCommandBarOpen,
      setIsCommandBarOpen,
      voiceSearchActive,
      setVoiceSearchActive,
      readerModeActive,
      setReaderModeActive,
      profiles,
      activeProfile,
      changeProfile,
      downloads,
      triggerDownload,
      history,
      addHistoryEntry,
      clearHistory,
      bookmarks,
      addBookmark,
      removeBookmark,
      passwords,
      extensions,
      toggleExtension,
      readingList,
      tasks,
      toggleTask,
      addTask,
      removeTask,
      notes,
      addNote,
      updateNote,
      removeNote
    }}>
      {children}
    </BrowserContext.Provider>
  );
}