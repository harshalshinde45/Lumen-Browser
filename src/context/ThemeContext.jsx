import React, { createContext, useState, useEffect } from 'react';
import { themes } from '../data/themes';

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [currentThemeId, setCurrentThemeId] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lumen-theme');
      return saved || 'obsidian-glass';
    }
    return 'obsidian-glass';
  });

  const activeTheme = themes.find(t => t.id === currentThemeId) || themes[0];

  useEffect(() => {
    const root = document.documentElement;
    
    // Inject all CSS variables defined for the active theme
    Object.entries(activeTheme.variables).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    
    // Update structural class tags
    themes.forEach(t => root.classList.remove(`theme-${t.id}`));
    root.classList.add(`theme-${activeTheme.id}`);
    
    if (activeTheme.isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }

    localStorage.setItem('lumen-theme', activeTheme.id);
  }, [activeTheme]);

  const setTheme = (themeId) => {
    if (themes.some(t => t.id === themeId)) {
      setCurrentThemeId(themeId);
    }
  };

  return (
    <ThemeContext.Provider value={{ currentTheme: activeTheme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
}