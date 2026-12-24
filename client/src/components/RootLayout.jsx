import { Outlet } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export default function RootLayout() {
  const { isDark } = useTheme(); // Only reads state, doesn't manage it
  
  return (
    <div className={`min-h-screen transition-colors duration-200 ${
      isDark ? 'dark bg-gray-900' : 'bg-gray-50'
    }`}>
      {/* Universal elements like toast notifications or global modals go here */}
      <Outlet />
    </div>
  );
}