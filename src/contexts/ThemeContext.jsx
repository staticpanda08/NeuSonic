import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('neusonic_theme') || 'default';
  });

  useEffect(() => {
    localStorage.setItem('neusonic_theme', theme);
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  const themes = [
    { id: 'default', name: 'Default Teal', primary: '#14b8a6', secondary: '#0f766e' },
    { id: 'pink', name: 'Hot Pink', primary: '#ec4899', secondary: '#be185d' },
    { id: 'orange', name: 'Sunset Orange', primary: '#f97316', secondary: '#c2410c' },
    { id: 'ocean-green', name: 'Ocean Green', primary: '#10b981', secondary: '#047857' },
    { id: 'wine-red', name: 'Wine Red', primary: '#e11d48', secondary: '#9f1239' },
    { id: 'navy-blue', name: 'Navy Blue', primary: '#3b82f6', secondary: '#1d4ed8' },
    { id: 'vinyl', name: 'Vinyl Mood', primary: '#27272a', secondary: '#18181b' }
  ];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
