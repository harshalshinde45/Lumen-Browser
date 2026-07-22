import React, { useContext, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Pin, BookOpen, Bookmark, History, Download, Puzzle, 
  Key, Users, Cpu, Palette, Settings, HelpCircle, MessageSquare, 
  Info, X, Send, Sparkles, AlertCircle, ChevronLeft, ChevronRight, Globe
} from 'lucide-react';

import WindowControls from './WindowControls';
import MenuBar from './MenuBar';
import TabBar from './TabBar';
import Toolbar from './Toolbar';
import StatusBar from './StatusBar';
import SearchBar from './SearchBar';

import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function BrowserWindow() {
  const browser = useContext(BrowserContext);
  const { activeTab, navigateActiveTab } = useTabs();
  const [aiMessage, setAiMessage] = useState('');
  const [aiHistory, setAiHistory] = useState([
    { sender: 'ai', text: 'Hello! I am your Lumen AI Copilot. How can I help you today?', timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const [isAiTyping, setIsAiTyping] = useState(false);

  const getSidebarIcon = (iconName) => {
    const icons = {
      Home: <Home size={15} />,
      Pin: <Pin size={15} className="rotate-45" />,
      BookOpen: <BookOpen size={15} />,
      Bookmark: <Bookmark size={15} />,
      History: <History size={15} />,
      Download: <Download size={15} />,
      Puzzle: <Puzzle size={15} />,
      Key: <Key size={15} />,
      Users: <Users size={15} />,
      Cpu: <Cpu size={15} />,
      Palette: <Palette size={15} />,
      Settings: <Settings size={15} />,
      HelpCircle: <HelpCircle size={15} />,
      MessageSquare: <MessageSquare size={15} />,
      Info: <Info size={15} />
    };
    return icons[iconName] || <Info size={15} />;
  };

  const handleAiSend = (e) => {
    e.preventDefault();
    if (!aiMessage.trim()) return;

    const userMsg = {
      sender: 'user',
      text: aiMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setAiHistory(prev => [...prev, userMsg]);
    const promptText = aiMessage.toLowerCase();
    setAiMessage('');
    setIsAiTyping(true);

    setTimeout(() => {
      let aiText = "I'm not sure how to assist with that. Ask me to 'summarize' or 'create a glass button'.";
      if (promptText.includes('summarize')) {
        aiText = "Lumen Browser is a premium, minimal, and elegant browser UI designed using React 19, Vite, and Tailwind CSS. It is configured with an Obsidian Glass theme overlay.";
      } else if (promptText.includes('button') || promptText.includes('glass')) {
        aiText = "Here's a premium glass CSS class you can apply to buttons:\n\n```css\n.glass-button {\n  background: rgba(255, 255, 255, 0.04);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  backdrop-filter: blur(20px);\n}\n```";
      }
      
      setAiHistory(prev => [...prev, {
        sender: 'ai',
        text: aiText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setIsAiTyping(false);
    }, 1500);
  };

  const sidebarCategories = [
    {
      category: 'Browse',
      items: [
        { id: 'home', label: 'New Tab', icon: 'Home' },
        { id: 'pinned', label: 'Pinned Tabs', icon: 'Pin' },
        { id: 'reading-list', label: 'Reading List', icon: 'BookOpen', badge: 4 }
      ]
    },
    {
      category: 'Library',
      items: [
        { id: 'bookmarks', label: 'Bookmarks', icon: 'Bookmark' },
        { id: 'history', label: 'History', icon: 'History' },
        { id: 'downloads', label: 'Downloads', icon: 'Download', badge: browser?.downloads.filter(d => d.status === 'active').length || null },
        { id: 'extensions', label: 'Extensions', icon: 'Puzzle' }
      ]
    },
    {
      category: 'System & Utilities',
      items: [
        { id: 'ai-assistant', label: 'AI Assistant', icon: 'Cpu' },
        { id: 'theme-selector', label: 'Theme Selector', icon: 'Palette' },
        { id: 'settings', label: 'Settings', icon: 'Settings' }
      ]
    }
  ];

  return (
    <div className="relative w-full max-w-[1240px] h-[780px] rounded-xl overflow-hidden glass-panel border border-white/[0.08] flex flex-col shadow-2xl bg-[#090B10]/75 select-none text-white font-sans animate-fade-in">
      <div className="flex items-center justify-between border-b border-white/[0.04] bg-black/10 select-none shrink-0 h-10 px-2">
        <div className="flex items-center gap-1.5">
          <WindowControls />
          <MenuBar />
        </div>
        <div className="text-[10px] text-white/30 font-medium font-sans pr-4 leading-none">
          Lumen Browser — {activeTab?.title}
        </div>
      </div>

      <TabBar />

      <Toolbar />

      <div className="flex-1 flex overflow-hidden w-full relative">
        <motion.div
          animate={{ width: browser?.isSidebarCollapsed ? 64 : 220 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-black/15 border-r border-white/[0.04] flex flex-col shrink-0 overflow-y-auto overflow-x-hidden p-2.5 select-none custom-scrollbar"
        >
          {sidebarCategories.map((cat) => (
            <div key={cat.category} className="mb-4">
              {!browser?.isSidebarCollapsed && (
                <div className="px-3 text-[9px] uppercase tracking-wider text-white/30 font-semibold mb-1">
                  {cat.category}
                </div>
              )}
              <div className="space-y-0.5">
                {cat.items.map(item => {
                  const isActive = browser?.activeSidebarId === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => browser?.setActiveSidebarId(item.id)}
                      className={`w-full flex items-center rounded-md px-3 py-2 text-xs font-medium cursor-default transition-all duration-150 ${
                        isActive
                          ? 'bg-[#4FD1C5]/10 text-[#4FD1C5]'
                          : 'text-white/60 hover:bg-white/[0.03] hover:text-white'
                      }`}
                    >
                      <span className="shrink-0">{getSidebarIcon(item.icon)}</span>
                      {!browser?.isSidebarCollapsed && (
                        <span className="ml-2.5 truncate flex-1 text-left leading-none">{item.label}</span>
                      )}
                      {!browser?.isSidebarCollapsed && item.badge && (
                        <span className="text-[9px] bg-white/[0.06] text-white/40 border border-white/[0.04] px-1.5 py-0.5 rounded font-bold shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          
          <div className="mt-auto">
            <button
              onClick={() => browser?.setIsSidebarCollapsed(!browser.isSidebarCollapsed)}
              className="w-full flex items-center rounded-md px-3 py-2 text-xs text-white/40 hover:text-white hover:bg-white/[0.03] cursor-default transition-colors duration-150"
            >
              {browser?.isSidebarCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              {!browser?.isSidebarCollapsed && <span className="ml-2 text-left leading-none">Collapse Sidebar</span>}
            </button>
          </div>
        </motion.div>

        <div className="flex-1 bg-[#11151D]/45 overflow-y-auto p-6 relative custom-scrollbar flex flex-col">
          {activeTab?.url !== 'lumen://newtab' ? (
            <div className="flex-1 flex flex-col rounded-lg border border-white/[0.06] bg-black/30 overflow-hidden shadow-inner relative select-none">
              <div className="px-4 py-2 border-b border-white/[0.04] bg-white/[0.02] text-[10px] text-white/40 flex items-center justify-between">
                <span>Secure sandboxed web frame</span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>100% Isolated</span>
                </span>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-white/60">
                <Globe size={48} className="text-[#4FD1C5] mb-4 opacity-75 animate-fade-in" />
                <h3 className="text-base font-semibold text-white mb-1.5">{activeTab?.title}</h3>
                <p className="text-xs text-white/40 max-w-sm mb-4 truncate">{activeTab?.url}</p>
                <button
                  onClick={() => navigateActiveTab('lumen://newtab')}
                  className="px-4 py-2 text-xs font-semibold rounded-md border border-white/[0.08] hover:bg-white/[0.04] text-white transition-all active:scale-95 duration-150"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-grow flex flex-col h-full animate-fade-in">
              {browser?.activeSidebarId === 'home' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                    <div>
                      <h2 className="text-xl font-bold text-white tracking-tight">Dashboard</h2>
                      <p className="text-xs text-white/40 mt-1">Lumen workspace overview</p>
                    </div>
                    <div className="text-xs text-right text-white/50">
                      <span className="text-[#4FD1C5]">Sunny</span> • 68°F
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                      <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">Sticky Notes</h4>
                      <div className="space-y-2">
                        {browser?.notes.slice(0, 2).map(n => (
                          <div key={n.id} className="p-2.5 rounded bg-black/20 border border-white/[0.04]">
                            <div className="text-xs font-semibold text-[#4FD1C5]">{n.title}</div>
                            <div className="text-[10px] text-white/50 mt-1 truncate">{n.content}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                      <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">Tasks checklist</h4>
                      <div className="space-y-2">
                        {browser?.tasks.slice(0, 3).map(t => (
                          <div 
                            key={t.id}
                            onClick={() => browser.toggleTask(t.id)}
                            className="flex items-center gap-2.5 p-2 rounded bg-black/20 border border-white/[0.04] cursor-default hover:border-white/[0.1] transition-colors"
                          >
                            <input 
                              type="checkbox" 
                              checked={t.completed} 
                              onChange={() => {}}
                              className="accent-[#4FD1C5] w-3 h-3 cursor-default" 
                            />
                            <span className={`text-[11px] truncate flex-1 leading-none ${t.completed ? 'line-through text-white/30' : 'text-white/70'}`}>
                              {t.text}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                      <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">Frequently Visited</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {browser?.bookmarks.slice(0, 4).map(b => (
                          <button
                            key={b.id}
                            onClick={() => navigateActiveTab(b.url)}
                            className="p-2.5 rounded bg-black/20 border border-white/[0.04] text-left hover:border-[#4FD1C5]/30 transition-all duration-150"
                          >
                            <div className="text-[10px] font-semibold text-white truncate leading-none">{b.title}</div>
                            <div className="text-[8px] text-white/30 truncate mt-1 leading-none">{b.url.replace('https://', '')}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {browser?.activeSidebarId === 'bookmarks' && (
                <div className="space-y-4">
                  <div className="border-b border-white/[0.06] pb-3">
                    <h2 className="text-lg font-bold text-white tracking-tight">Bookmarks Library</h2>
                    <p className="text-[11px] text-white/40 mt-0.5">Quick access shortcuts</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {browser?.bookmarks.map(bm => (
                      <div 
                        key={bm.id} 
                        onClick={() => navigateActiveTab(bm.url)}
                        className="p-3 rounded-lg border border-white/[0.06] hover:border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.04] flex items-center justify-between transition-colors cursor-default"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{bm.title}</div>
                          <div className="text-[10px] text-white/40 truncate max-w-sm mt-0.5">{bm.url}</div>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); browser.removeBookmark(bm.id); }}
                          className="p-1 rounded text-white/30 hover:bg-white/[0.06] hover:text-white transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {browser?.activeSidebarId === 'history' && (
                <div className="space-y-4">
                  <div className="border-b border-white/[0.06] pb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-white tracking-tight">Browsing Logs</h2>
                      <p className="text-[11px] text-white/40 mt-0.5">Chronological timeline history</p>
                    </div>
                    <button 
                      onClick={() => browser.clearHistory()}
                      className="px-2.5 py-1 text-[10px] font-semibold rounded bg-white/[0.04] border border-white/[0.08] hover:bg-red-500/20 hover:text-red-400 transition-colors cursor-default"
                    >
                      Clear All History
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-[460px] overflow-y-auto custom-scrollbar">
                    {browser?.history.length === 0 ? (
                      <div className="text-center py-12 text-xs text-white/30">History log cleared</div>
                    ) : (
                      browser?.history.map(hist => (
                        <div 
                          key={hist.id}
                          onClick={() => navigateActiveTab(hist.url)}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.01] hover:bg-white/[0.03] border border-transparent hover:border-white/[0.04] transition-colors cursor-default"
                        >
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-medium text-white truncate block">{hist.title}</span>
                            <span className="text-[9px] text-white/40 truncate block mt-0.5">{hist.url}</span>
                          </div>
                          <span className="text-[9px] text-white/30 font-mono pl-4 shrink-0">
                            {new Date(hist.visitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {browser?.activeSidebarId === 'downloads' && (
                <div className="space-y-4">
                  <div className="border-b border-white/[0.06] pb-3">
                    <h2 className="text-lg font-bold text-white tracking-tight">Downloads Queue</h2>
                    <p className="text-[11px] text-white/40 mt-0.5">Active and finished files</p>
                  </div>
                  <div className="space-y-3">
                    {browser?.downloads.map(dl => (
                      <div key={dl.id} className="p-3 rounded-lg border border-white/[0.06] bg-black/20 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white truncate max-w-sm">{dl.filename}</span>
                          <span className="text-white/40 shrink-0 font-mono">{dl.size}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.04] border border-white/[0.04] overflow-hidden w-full relative">
                          <div 
                            className={`h-full transition-all duration-300 ${dl.status === 'active' ? 'bg-[#4FD1C5]' : 'bg-white/40'}`} 
                            style={{ width: `${dl.progress}%` }} 
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-white/40">
                          <span className="capitalize">{dl.status} • {dl.progress}%</span>
                          {dl.status === 'active' && <span>{dl.speed}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {browser?.activeSidebarId === 'theme-selector' && (
                <div className="space-y-4">
                  <div className="border-b border-white/[0.06] pb-3">
                    <h2 className="text-lg font-bold text-white tracking-tight">Theme Customization</h2>
                    <p className="text-[11px] text-white/40 mt-0.5">Select visual styles and overlay parameters</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {browser?.themes.map(t => (
                      <div 
                        key={t.id}
                        onClick={() => browser.setTheme(t.id)}
                        className={`p-4 rounded-xl border cursor-default transition-all duration-200 bg-white/[0.01] hover:bg-white/[0.03] ${
                          browser.currentTheme.id === t.id 
                            ? 'border-[#4FD1C5] shadow-[0_0_15px_rgba(79,209,197,0.15)] bg-white/[0.04]' 
                            : 'border-white/[0.06] hover:border-white/[0.12]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-sm font-bold text-white">{t.name}</div>
                          {browser.currentTheme.id === t.id && (
                            <span className="text-[9px] bg-[#4FD1C5]/20 text-[#4FD1C5] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Active</span>
                          )}
                        </div>
                        <p className="text-[11px] text-white/40 leading-relaxed">{t.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!['home', 'bookmarks', 'history', 'downloads', 'theme-selector'].includes(browser?.activeSidebarId) && (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-white/45 py-12">
                  <AlertCircle size={40} className="text-[#4FD1C5] mb-3 opacity-70 animate-pulse" />
                  <h3 className="text-base font-semibold text-white capitalize mb-1">
                    {browser?.activeSidebarId?.replace('-', ' ')}
                  </h3>
                  <p className="text-xs text-white/40 max-w-xs leading-relaxed">
                    This section is ready for visual component assembly. Core Context hooks and states are pre-bound.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <AnimatePresence>
          {browser?.isAIPanelOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-black/15 border-l border-white/[0.04] shrink-0 flex flex-col overflow-hidden select-none"
            >
              <div className="p-3 border-b border-white/[0.04] bg-white/[0.01] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={14} className="text-[#4FD1C5]" />
                  <span className="text-xs font-bold text-white">Lumen AI Assistant</span>
                </div>
                <button
                  onClick={() => browser?.setIsAIPanelOpen(false)}
                  className="p-1 rounded text-white/40 hover:bg-white/[0.04] hover:text-white transition-colors cursor-default"
                >
                  <X size={13} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 custom-scrollbar bg-black/10">
                {aiHistory.map((msg, idx) => (
                  <div key={idx} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-[85%] rounded-lg p-2.5 text-[11px] leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#4FD1C5] text-[#090B10] font-medium'
                        : 'bg-white/[0.04] text-white border border-white/[0.06]'
                    }`}>
                      {msg.text}
                    </div>
                    <span className="text-[8px] text-white/30 mt-1 select-none font-mono">{msg.timestamp}</span>
                  </div>
                ))}

                {isAiTyping && (
                  <div className="flex items-start gap-1 p-2 bg-white/[0.02] border border-white/[0.04] rounded-lg w-16">
                    <span className="animate-typing-dot" />
                    <span className="animate-typing-dot" />
                    <span className="animate-typing-dot" />
                  </div>
                )}
              </div>

              <div className="px-3 py-2 bg-black/5 border-t border-white/[0.04] space-y-1 shrink-0">
                <span className="text-[8px] uppercase tracking-wider text-white/30 font-semibold mb-1 block">Quick Prompts</span>
                <div className="space-y-1">
                  {['Summarize open page', 'Glass Button template'].map(p => (
                    <button
                      key={p}
                      onClick={() => setAiMessage(p)}
                      className="w-full text-left truncate px-2 py-1 text-[10px] text-white/50 hover:text-[#4FD1C5] bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] rounded transition-all cursor-default"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAiSend} className="p-3 border-t border-white/[0.04] bg-white/[0.01] flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  placeholder="Ask Lumen AI..."
                  value={aiMessage}
                  onChange={(e) => setAiMessage(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg bg-black/35 border border-white/[0.06] text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#4FD1C5]/40"
                />
                <button
                  type="submit"
                  className="p-2 rounded-lg bg-[#4FD1C5] hover:bg-[#3db8ab] text-[#090B10] active:scale-95 transition-all duration-150 shrink-0 cursor-default"
                >
                  <Send size={12} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <StatusBar />

      <SearchBar />
    </div>
  );
}