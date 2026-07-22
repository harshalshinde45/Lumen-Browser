export const sidebarStructure = [
  {
    category: 'Browse',
    items: [
      { id: 'home', label: 'New Tab', icon: 'Home', path: '/' },
      { id: 'pinned', label: 'Pinned Tabs', icon: 'Pin', path: '/pinned' },
      { id: 'reading-list', label: 'Reading List', icon: 'BookOpen', path: '/reading-list', badge: 4 }
    ]
  },
  {
    category: 'Library',
    items: [
      { id: 'bookmarks', label: 'Bookmarks', icon: 'Bookmark', path: '/bookmarks' },
      { id: 'history', label: 'History', icon: 'History', path: '/history' },
      { id: 'downloads', label: 'Downloads', icon: 'Download', path: '/downloads', badge: 1 },
      { id: 'extensions', label: 'Extensions', icon: 'Puzzle', path: '/extensions' }
    ]
  },
  {
    category: 'Security & Access',
    items: [
      { id: 'passwords', label: 'Passwords', icon: 'Key', path: '/passwords' },
      { id: 'profiles', label: 'Profiles', icon: 'Users', path: '/profiles' }
    ]
  },
  {
    category: 'System',
    items: [
      { id: 'ai-assistant', label: 'AI Assistant', icon: 'Cpu', path: '/ai-assistant' },
      { id: 'theme-selector', label: 'Theme Selector', icon: 'Palette', path: '/theme-selector' },
      { id: 'settings', label: 'Settings', icon: 'Settings', path: '/settings' }
    ]
  },
  {
    category: 'Support',
    items: [
      { id: 'help', label: 'Help Center', icon: 'HelpCircle', path: '/help' },
      { id: 'feedback', label: 'Send Feedback', icon: 'MessageSquare', path: '/feedback' },
      { id: 'about', label: 'About Lumen', icon: 'Info', path: '/about' }
    ]
  }
];