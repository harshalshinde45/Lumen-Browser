// Production-grade mock data for Lumen Browser

// 1. Weather Widget Data
export const weatherData = {
  temp: 68,
  condition: 'Mostly Clear',
  location: 'San Francisco, CA',
  high: 72,
  low: 54,
  humidity: '62%',
  wind: '12 mph NW',
  forecast: [
    { time: '12 PM', temp: 66, condition: 'Sunny' },
    { time: '3 PM', temp: 70, condition: 'Sunny' },
    { time: '6 PM', temp: 64, condition: 'Clear' },
    { time: '9 PM', temp: 58, condition: 'Clear' },
    { time: '12 AM', temp: 55, condition: 'Clear' }
  ]
};

// 2. Calendar Events (VisionOS/Arc productivity feel)
export const calendarEvents = [
  {
    id: 'cal-1',
    title: 'Product Design Review',
    time: '10:00 AM - 11:00 AM',
    duration: '1h',
    organizer: 'Sarah Jenkins',
    status: 'Accepted',
    meetingLink: 'https://meet.google.com/abc-defg-hij',
    tags: ['Work', 'Design']
  },
  {
    id: 'cal-2',
    title: 'Sync with Engineering Team',
    time: '1:30 PM - 2:15 PM',
    duration: '45m',
    organizer: 'Alex River',
    status: 'Tentative',
    meetingLink: 'https://meet.google.com/klm-nopq-rst',
    tags: ['Sprint', 'Dev']
  },
  {
    id: 'cal-3',
    title: '1-on-1: Design Feedback',
    time: '4:00 PM - 4:30 PM',
    duration: '30m',
    organizer: 'Marcus V.',
    status: 'Accepted',
    meetingLink: 'https://zoom.us/j/987654321',
    tags: ['Feedback']
  }
];

// 3. User Tasks (Dashboard Checklist)
export const tasksData = [
  { id: 'task-1', text: 'Review feedback on PR #142', completed: true, priority: 'high', category: 'Dev' },
  { id: 'task-2', text: 'Prepare slides for sprint planning', completed: false, priority: 'high', category: 'Work' },
  { id: 'task-3', text: 'Bookmark new Figma design variables', completed: false, priority: 'medium', category: 'Design' },
  { id: 'task-4', text: 'Upgrade Lucide icon packages', completed: true, priority: 'low', category: 'Maintenance' },
  { id: 'task-5', text: 'Update browser user-agent settings test', completed: false, priority: 'medium', category: 'Dev' }
];

// 4. Downloads Manager (Active & Completed downloads)
export const downloadsData = [
  {
    id: 'dl-1',
    filename: 'framer-motion-assets-pack.zip',
    size: '142.4 MB',
    progress: 100,
    speed: '0 KB/s',
    status: 'completed',
    url: 'https://github.com/framer/motion/releases/assets.zip',
    addedAt: '2026-07-20T10:15:30Z',
    category: 'archive'
  },
  {
    id: 'dl-2',
    filename: 'lumen-desktop-release-macOS.dmg',
    size: '350.0 MB',
    progress: 42,
    speed: '4.8 MB/s',
    status: 'active',
    url: 'https://lumen.browser/downloads/lumen-desktop-release-macOS.dmg',
    addedAt: '2026-07-20T15:10:00Z',
    category: 'application'
  },
  {
    id: 'dl-3',
    filename: 'design-specification-guidelines.pdf',
    size: '12.8 MB',
    progress: 100,
    speed: '0 KB/s',
    status: 'completed',
    url: 'https://lumen.design/specs/guidelines.pdf',
    addedAt: '2026-07-19T14:20:00Z',
    category: 'document'
  },
  {
    id: 'dl-4',
    filename: 'ambient-nature-wallpaper.jpg',
    size: '4.2 MB',
    progress: 0,
    speed: '0 KB/s',
    status: 'paused',
    url: 'https://unsplash.com/photos/ambient-nature.jpg',
    addedAt: '2026-07-19T09:05:00Z',
    category: 'image'
  }
];

// 5. Notes Widget (Quick sticky notes)
export const notesData = [
  {
    id: 'note-1',
    title: 'Color Palettes Inspirations',
    content: 'Warm neutrals: #FAF6F0. Obsidian darks: #090B10, #11151D. Accent highlights: #4FD1C5. Look at Apple VisionOS glass values.',
    updatedAt: '2026-07-20T14:30:00Z',
    category: 'Design'
  },
  {
    id: 'note-2',
    title: 'Sprint Checklist',
    content: '- Finalize globals.css variables\n- Build Sidebar collapser animation\n- Standardize on Lucide icons pack\n- Formulate AI prompt presets',
    updatedAt: '2026-07-20T11:12:00Z',
    category: 'Work'
  },
  {
    id: 'note-3',
    title: 'Personal Goals',
    content: 'Learn more about React 19 server actions. Read the updated Framer Motion documentation on layout animations.',
    updatedAt: '2026-07-18T09:00:00Z',
    category: 'Learning'
  }
];

// 6. Quick Links (Top sites icons grid)
export const quickLinksData = [
  { id: 'ql-1', title: 'GitHub', url: 'https://github.com', domain: 'github.com', category: 'Dev' },
  { id: 'ql-2', title: 'Figma', url: 'https://figma.com', domain: 'figma.com', category: 'Design' },
  { id: 'ql-3', title: 'Linear', url: 'https://linear.app', domain: 'linear.app', category: 'Work' },
  { id: 'ql-4', title: 'Vercel', url: 'https://vercel.com', domain: 'vercel.com', category: 'Dev' },
  { id: 'ql-5', title: 'Dribbble', url: 'https://dribbble.com', domain: 'dribbble.com', category: 'Design' },
  { id: 'ql-6', title: 'Tailwind CSS', url: 'https://tailwindcss.com', domain: 'tailwindcss.com', category: 'Docs' },
  { id: 'ql-7', title: 'Google Meet', url: 'https://meet.google.com', domain: 'meet.google.com', category: 'Work' },
  { id: 'ql-8', title: 'YouTube', url: 'https://youtube.com', domain: 'youtube.com', category: 'Entertainment' }
];

// 7. Continue Browsing (Cross-device sync / Recently closed tabs)
export const continueBrowsingData = [
  {
    id: 'cb-1',
    title: 'React 19 Hooks API Reference',
    url: 'https://react.dev/reference/react/hooks',
    domain: 'react.dev',
    device: 'iPhone 15 Pro',
    closedAt: '2026-07-20T15:05:00Z'
  },
  {
    id: 'cb-2',
    title: 'Framer Motion: Layout Orchestration',
    url: 'https://framer.com/motion/layout-animations',
    domain: 'framer.com',
    device: 'iPad Pro 12.9"',
    closedAt: '2026-07-20T12:40:00Z'
  },
  {
    id: 'cb-3',
    title: 'VisionOS Glassmorphism Guidelines',
    url: 'https://developer.apple.com/design/visionos',
    domain: 'developer.apple.com',
    device: 'Mac Studio',
    closedAt: '2026-07-19T22:15:00Z'
  }
];

// 8. Browser Visited History (Chronological timeline logs)
export const historyData = [
  { id: 'hist-1', title: 'Tailwind CSS - Customizing Colors', url: 'https://tailwindcss.com/docs/customizing-colors', category: 'docs', visitedAt: '2026-07-20T15:02:10Z' },
  { id: 'hist-2', title: 'GitHub - google/antigravity-sdk', url: 'https://github.com/google/antigravity-sdk', category: 'code', visitedAt: '2026-07-20T14:44:30Z' },
  { id: 'hist-3', title: 'Vercel Deployment Dashboard', url: 'https://vercel.com/dashboard', category: 'cloud', visitedAt: '2026-07-20T13:20:15Z' },
  { id: 'hist-4', title: 'Linear - Sprint Dashboard', url: 'https://linear.app/lumen-browser/sprint-12', category: 'task', visitedAt: '2026-07-20T10:15:00Z' },
  { id: 'hist-5', title: 'Raycast Store - Custom Extensions', url: 'https://raycast.com/store', category: 'store', visitedAt: '2026-07-20T09:12:45Z' },
  { id: 'hist-6', title: 'Niels Bohr Institute - Antigravity Research', url: 'https://nbi.ku.dk/science/antigravity', category: 'education', visitedAt: '2026-07-19T18:30:00Z' },
  { id: 'hist-7', title: 'Nothing OS Design principles', url: 'https://nothing.tech/design', category: 'design', visitedAt: '2026-07-19T14:22:18Z' },
  { id: 'hist-8', title: 'Vite JS Guide - HMR configurations', url: 'https://vite.dev/guide/features.html', category: 'docs', visitedAt: '2026-07-19T11:05:00Z' }
];

// 9. Bookmarks Collection
export const bookmarksData = [
  { id: 'bm-1', title: 'Framer Motion Docs', url: 'https://www.framer.com/motion/', folder: 'Development', rating: 5 },
  { id: 'bm-2', title: 'Dribbble - Modern Dark UI Designs', url: 'https://dribbble.com/search/dark-ui', folder: 'Design', rating: 4 },
  { id: 'bm-3', title: 'Google Fonts - Inter', url: 'https://fonts.google.com/specimen/Inter', folder: 'Design', rating: 5 },
  { id: 'bm-4', title: 'Agy CLI SDK Reference', url: 'https://github.com/google/antigravity/sdk/ref', folder: 'Work', rating: 5 },
  { id: 'bm-5', title: 'Vercel Pricing Details', url: 'https://vercel.com/pricing', folder: 'Work', rating: 3 },
  { id: 'bm-6', title: 'Linear API Guides', url: 'https://developers.linear.app/docs/', folder: 'Development', rating: 4 },
  { id: 'bm-7', title: 'CSS Glassmorphism Generator', url: 'https://cssglass.io/', folder: 'Tools', rating: 4 }
];

// 10. Browser Extensions
export const extensionsData = [
  {
    id: 'ext-1',
    name: 'Antigravity Workspace Helper',
    description: 'Binds active dev workspace folders directly to the browser sidecar terminal panel.',
    version: '1.2.4',
    rating: 4.9,
    enabled: true,
    author: 'Google Antigravity Team'
  },
  {
    id: 'ext-2',
    name: 'React Developer Tools',
    description: 'Adds React debugging tools to the browser Developer Console panel.',
    version: '6.0.2',
    rating: 4.7,
    enabled: true,
    author: 'Meta Open Source'
  },
  {
    id: 'ext-3',
    name: 'Figma DevMode Inspector',
    description: 'Enables quick inspecting of CSS properties and theme variables inside Figma layouts.',
    version: '2.1.0',
    rating: 4.2,
    enabled: false,
    author: 'Figma Org'
  },
  {
    id: 'ext-4',
    name: 'Wappalyzer Tech Analyzer',
    description: 'Identifies stack tools, libraries, and hosting components of visited web pages.',
    version: '4.0.8',
    rating: 4.5,
    enabled: true,
    author: 'Wappalyzer Corp'
  }
];

// 11. Saved Passwords (Secure representation)
export const passwordsData = [
  { id: 'pw-1', site: 'GitHub', url: 'https://github.com', username: 'harshal_shinde_dev', length: 18, strength: 'strong', updatedAt: '2026-06-15T09:20:00Z' },
  { id: 'pw-2', site: 'Figma Workspace', url: 'https://figma.com', username: 'harshal@lumen.design', length: 14, strength: 'medium', updatedAt: '2026-07-02T14:10:00Z' },
  { id: 'pw-3', site: 'Vercel Platform', url: 'https://vercel.com', username: 'shinde_harshal@vercel', length: 22, strength: 'strong', updatedAt: '2026-07-18T10:05:00Z' },
  { id: 'pw-4', site: 'Linear App', url: 'https://linear.app', username: 'h.shinde@linear.io', length: 16, strength: 'strong', updatedAt: '2026-05-24T18:30:00Z' }
];

// 12. Workspace Profiles (Arc Space feel)
export const profilesData = [
  { id: 'prof-1', name: 'Work Profile', type: 'professional', avatar: '💼', color: '#4FD1C5', isActive: true, tabsOpened: 12 },
  { id: 'prof-2', name: 'Personal', type: 'casual', avatar: '🏠', color: '#EC4899', isActive: false, tabsOpened: 4 },
  { id: 'prof-3', name: 'Dev Labs', type: 'technical', avatar: '🧪', color: '#8B5CF6', isActive: false, tabsOpened: 24 }
];

// 13. Reading List Articles
export const readingListData = [
  { id: 'rl-1', title: 'Why Framer Motion layoutId is magical', url: 'https://framer.com/blog/layoutId', author: 'Matt Perry', readingProgress: 60, duration: '8 min read', dateAdded: '2026-07-19T10:00:00Z' },
  { id: 'rl-2', title: 'Mastering the CSS backdrop-filter property', url: 'https://css-tricks.com/backdrop-filter-tricks', author: 'Sarah Drasner', readingProgress: 0, duration: '12 min read', dateAdded: '2026-07-18T14:30:00Z' },
  { id: 'rl-3', title: 'VisionOS spatial interface hierarchy guidelines', url: 'https://developer.apple.com/design/spatial-layout', author: 'Apple UX Group', readingProgress: 100, duration: '20 min read', dateAdded: '2026-07-15T09:12:00Z' },
  { id: 'rl-4', title: 'The state of React 19 Server Components', url: 'https://reactjs.org/blog/server-components-state', author: 'Dan Abramov', readingProgress: 15, duration: '15 min read', dateAdded: '2026-07-19T21:40:00Z' }
];

// 14. AI Assistant Panel / Simulated Responses
export const aiAssistantData = {
  suggestedPrompts: [
    'Summarize this open page content',
    'Write a Tailwind Glassmorphic button card component',
    'Help me debug an active Vite HMR socket issue',
    'Generate a calm theme configuration for silent dark colors'
  ],
  typingResponses: [
    {
      trigger: 'summarize',
      response: 'Lumen Browser is a state-of-the-art browser shell built on React 19 and Tailwind CSS. Its design core features a beautiful obsidian glassmorphism skin with custom-calibrated color tokens and high-performance Framer Motion micro-interactions. The framework isolates workspace directories and handles modular routing through its custom layouts.'
    },
    {
      trigger: 'button',
      response: 'Here is a custom premium Tailwind glass button template:\n\n```jsx\n<button className="px-4 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.15] text-white rounded-lg backdrop-blur-md shadow-md transition-all duration-150 active:scale-[0.98]">\n  Obsidian Action\n</button>\n```'
    },
    {
      trigger: 'default',
      response: 'I am your Lumen AI Sidecar. I can assist you with compiling designs, auditing open scripts, translating pages, managing tabs, or helping you build code with the Google Antigravity developer workspace toolchain. What can I build for you today?'
    }
  ],
  messageHistory: [
    { id: 'msg-1', sender: 'ai', text: 'Hello! I am your Lumen AI Copilot. I can inspect your open pages, search the web, write scripts, or assist with browser organization. How can I help you today?', timestamp: '2026-07-20T15:15:00Z' }
  ]
};