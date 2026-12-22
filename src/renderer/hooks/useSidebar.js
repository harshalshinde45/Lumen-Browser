import { useContext } from 'react';
import { BrowserContext } from '../context/BrowserContext';

export default function useSidebar() {
  const context = useContext(BrowserContext);
  if (!context) {
    throw new Error('useSidebar must be used within a BrowserProvider');
  }

  return {
    activeSidebarId: context.activeSidebarId,
    setActiveSidebarId: context.setActiveSidebarId,
    isSidebarCollapsed: Boolean(context.settings?.isSidebarCollapsed),
    setIsSidebarCollapsed: (collapsed) => context.updateSettings({ isSidebarCollapsed: Boolean(collapsed) }),
  };
}
