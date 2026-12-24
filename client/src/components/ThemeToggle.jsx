import { useTheme } from '../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      aria-label="Toggle dark mode"
      className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors 
        bg-gray-100 dark:bg-gray-700 
        text-gray-700 dark:text-gray-200 
        hover:bg-gray-200 dark:hover:bg-gray-600 ${className}`}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
      <span className="text-sm font-medium hidden sm:inline">
        {isDark ? 'Light' : 'Dark'}
      </span>
    </button>
  );
}