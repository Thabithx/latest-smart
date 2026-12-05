import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);

const STORAGE_KEY = 'ls_theme_mode';

export function ThemeProvider({ children }) {
   const [theme, setTheme] = useState(() => {
      try {
         const saved = localStorage.getItem(STORAGE_KEY);
         return saved === 'crimson' || saved === 'white' ? saved : 'white';
      } catch {
         return 'white';
      }
   });

   useEffect(() => {
      document.documentElement.setAttribute('data-theme', theme);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
         themeMeta.setAttribute('content', theme === 'white' ? '#FFFFFF' : '#8F0002');
      }
      try {
         localStorage.setItem(STORAGE_KEY, theme);
      } catch {
         // Ignore private mode storage errors
      }
   }, [theme]);

   const toggleTheme = () => {
      setTheme((prev) => (prev === 'white' ? 'crimson' : 'white'));
   };

   return (
      <ThemeContext.Provider
         value={{
            theme,
            isWhiteMode: theme === 'white',
            isCrimsonMode: theme === 'crimson',
            toggleTheme,
            setTheme
         }}
      >
         {children}
      </ThemeContext.Provider>
   );
}
