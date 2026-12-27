import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Import pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Habits from './pages/Habits';
import Goals from './pages/Goals';
import Wealth from './pages/Wealth';
import Admin from './pages/Admin';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyOTP from './pages/verifyOTP';
import {ThemeProvider} from './context/ThemeContext';
import RootLayout from './components/RootLayout';
function App() {
  return (
    <ThemeProvider>
        <BrowserRouter>
        <AuthProvider>
          <Routes>
          {/* Public Routes */}
          <Route element={<RootLayout />}>

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          {/* Protected Routes wrapped in Layout */}
          <Route element={<Layout />}>
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/expenses" element={<ProtectedRoute><Expenses /></ProtectedRoute>} />
            <Route path="/habits" element={<ProtectedRoute><Habits /></ProtectedRoute>} />
            <Route path="/goals" element={<ProtectedRoute><Goals /></ProtectedRoute>} />
            <Route path="/wealth" element={<ProtectedRoute><Wealth /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
          </Route>
          </Route>
          {/* Redirect root to dashboard */}
          <Route path="*" element={
  <ProtectedRoute>
    <Navigate to="/dashboard" replace />
  </ProtectedRoute>
} />
        </Routes>
        </AuthProvider>
      </BrowserRouter>
    
    </ThemeProvider>
  );
}

export default App;