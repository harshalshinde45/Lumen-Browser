import React from 'react';
import { Plus } from 'lucide-react';
import useTabs from '../../hooks/useTabs';
import Tab from './Tab';

export default function TabBar() {
  const { tabs, openTab } = useTabs();

  const pinnedTabs = tabs.filter(t => t.isPinned);
  const regularTabs = tabs.filter(t => !t.isPinned);

  const handleAddNewTab = () => {
    openTab('lumen://newtab', 'New Tab');
  };

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-black/10 border-b border-white/[0.04] w-full overflow-hidden select-none shrink-0">
      {pinnedTabs.length > 0 && (
        <div className="flex items-center gap-1.5 pr-2 border-r border-white/[0.06] shrink-0">
          {pinnedTabs.map(tab => (
            <Tab key={tab.id} tab={tab} />
          ))}
        </div>
      )}

      <div className="flex-1 flex items-center gap-1.5 overflow-x-auto pr-2 custom-scrollbar">
        {regularTabs.map(tab => (
          <Tab key={tab.id} tab={tab} />
        ))}
      </div>

      <button
        onClick={handleAddNewTab}
        className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/[0.04] active:scale-95 transition-all duration-150 shrink-0"
        title="Open New Tab (Cmd+T)"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}