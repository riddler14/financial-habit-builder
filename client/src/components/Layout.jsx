import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext'; // ✅ IMPORT GLOBAL HOOK
import { 
  LayoutDashboard, CreditCard, CheckSquare, Target, 
  TrendingUp, Shield, LogOut, Menu, X, Sun, Moon 
} from 'lucide-react';
import { useState } from 'react';
import QuickAddFab from './QuickAddFab'; 

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expenses', icon: CreditCard },
  { to: '/habits', label: 'Habits', icon: CheckSquare },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/wealth', label: 'Wealth', icon: TrendingUp },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { isDark, toggle } = useTheme(); // ✅ USE GLOBAL STATE INSTEAD OF LOCAL
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  
  // ❌ REMOVED: Local darkMode state and useEffect
  // ❌ REMOVED: localStorage reads/writes for theme
  // ❌ REMOVED: window.matchMedia checks

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const fullNav = user?.role === 'admin' 
    ? [...navItems, { to: '/admin', label: 'Admin', icon: Shield }] 
    : navItems;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex transition-colors duration-200">
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-col fixed h-full transition-colors duration-200">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-blue-600 dark:text-blue-400">FinHabit</h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{user?.name}</p>
          </div>
          {/* ✅ CONNECTED TO GLOBAL TOGGLE */}
          <button 
            onClick={toggle}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors"
            aria-label="Toggle dark mode"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {fullNav.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-50 px-4 py-3 flex items-center justify-between transition-colors duration-200">
        <h1 className="text-lg font-bold text-blue-600 dark:text-blue-400">FinHabit</h1>
        <div className="flex items-center gap-2">
          {/* ✅ CONNECTED TO GLOBAL TOGGLE */}
          <button 
            onClick={toggle} 
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
            aria-label="Toggle dark mode"
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button 
            onClick={() => setMobileOpen(!mobileOpen)} 
            className="p-2 text-gray-700 dark:text-gray-300"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setMobileOpen(false)}>
          <div className="absolute right-0 top-0 bottom-0 w-64 bg-white dark:bg-gray-800 shadow-xl p-4 pt-16 space-y-1 transition-colors duration-200" onClick={e => e.stopPropagation()}>
            {fullNav.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                    isActive ? 'bg-blue-600 text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
            <button 
              onClick={() => { handleLogout(); setMobileOpen(false); }}
              className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-sm font-medium text-red-600 dark:text-red-400 mt-4"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
    <main className="flex-1 md:ml-64 min-h-screen bg-gray-200 dark:bg-gray-950 transition-colors duration-200">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <Outlet />
  </div>
</main>

      {user && <QuickAddFab />}
    </div>
  );
}