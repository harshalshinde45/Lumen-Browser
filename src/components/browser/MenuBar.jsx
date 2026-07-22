import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const MENU_ITEMS = {
  File: ['New Tab (Cmd+T)', 'New Window', 'Open File...', 'Close Tab (Cmd+W)', 'Save Page As...', 'Print...'],
  Edit: ['Undo', 'Redo', 'Cut', 'Copy', 'Paste', 'Select All', 'Find...'],
  View: ['Zoom In', 'Zoom Out', 'Actual Size', 'Toggle Sidebar', 'Toggle Developer Tools', 'Enter Full Screen'],
  History: ['Back', 'Forward', 'Recently Closed', 'Show All History', 'Clear History...'],
  Bookmarks: ['Bookmark This Tab', 'Bookmark All Tabs', 'Show Bookmarks Manager', 'Import Bookmarks...'],
  Profiles: ['Work Profile', 'Personal Profile', 'Dev Labs Profile', 'Manage Profiles...'],
  Window: ['Minimize', 'Zoom', 'Bring All to Front'],
  Tools: ['Extensions', 'Task Manager', 'Clear Browsing Data...'],
  Help: ['Lumen Help', 'Send Feedback...', 'About Lumen']
};

export default function MenuBar() {
  const [activeMenu, setActiveMenu] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMenuClick = (menu) => {
    if (activeMenu === menu) {
      setActiveMenu(null);
    } else {
      setActiveMenu(menu);
    }
  };

  const handleMouseEnter = (menu) => {
    if (activeMenu !== null) {
      setActiveMenu(menu);
    }
  };

  return (
    <div ref={containerRef} className="flex items-center gap-1.5 px-3 py-1 select-none z-50 text-xs font-medium text-white/70">
      {Object.keys(MENU_ITEMS).map((menuName) => {
        const isOpen = activeMenu === menuName;
        return (
          <div key={menuName} className="relative">
            <button
              onClick={() => handleMenuClick(menuName)}
              onMouseEnter={() => handleMouseEnter(menuName)}
              className={`px-2.5 py-1.5 rounded-md hover:bg-white/[0.04] hover:text-white transition-all duration-150 cursor-default ${
                isOpen ? 'bg-white/[0.06] text-white' : ''
              }`}
            >
              {menuName}
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute top-full left-0 mt-1 w-52 rounded-lg glass-dropdown p-1.5 border border-white/[0.08] shadow-2xl z-50"
                >
                  {MENU_ITEMS[menuName].map((item, idx) => {
                    const isDivider = item === 'divider';
                    if (isDivider) {
                      return <div key={idx} className="h-px bg-white/[0.06] my-1" />;
                    }
                    return (
                      <button
                        key={item}
                        onClick={() => setActiveMenu(null)}
                        className="w-full text-left px-3 py-2 text-xs font-normal text-white/80 hover:text-white hover:bg-[#4FD1C5]/20 hover:text-[#4FD1C5] rounded-md transition-colors duration-150 cursor-default flex items-center justify-between"
                      >
                        <span>{item.split(' (')[0]}</span>
                        {item.includes('(') && (
                          <span className="text-[10px] text-white/40 font-mono">
                            {item.split(' (')[1].replace(')', '')}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}