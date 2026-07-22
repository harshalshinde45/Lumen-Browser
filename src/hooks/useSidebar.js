import { useContext } from 'react';
import { BrowserContext } from '../context/BrowserContext';

export default function useSidebar() {
  const context = useContext(BrowserContext);
  if (!context) {
    throw new Error('useSidebar must be used within a BrowserProvider');
  }
  
  // Expose only sidebar-related attributes and methods from BrowserContext
  return {
    activeSidebarId: context.activeSidebarId,
    setActiveSidebarId: context.setActiveSidebarId,
    isSidebarCollapsed: context.isSidebarCollapsed,
    setIsSidebarCollapsed: context.setIsSidebarCollapsed
  };
}