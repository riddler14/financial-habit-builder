import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // ✅ SHOW LOADING STATE WHILE CHECKING AUTH
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // ✅ REDIRECT TO LOGIN IF NOT AUTHENTICATED
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // ✅ RESTRICT ADMIN ROUTES
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}