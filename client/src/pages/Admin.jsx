import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext'; // ✅ Use AuthContext instead of localStorage
import { Users, Target, TrendingUp, DollarSign, Download, Trash2, MessageSquare } from 'lucide-react';

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [adminResponseText, setAdminResponseText] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ✅ SAFE: Get current user from AuthContext
  const { user: currentUser } = useAuth();

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [analyticsRes, usersRes, feedbackRes] = await Promise.all([
          api.get('/admin/analytics'),
          api.get('/admin/users'),
          api.get('/feedback/admin/all')
        ]);
        setStats(analyticsRes.data);
        setUsers(usersRes.data?.users || usersRes.data || []);
        setFeedbacks(feedbackRes.data);
      } catch (err) {
        console.error('Failed to fetch admin data:', err);
        setError(err.response?.data?.error || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

  const handleExport = async () => {
    try {
      const response = await api.get('/admin/analytics/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `finhabit_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (_) {
      alert('Failed to download report');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete user');
    }
  };

  // ✅ NEW: Handle Feedback Response
  const handleUpdateFeedback = async () => {
    if (!selectedFeedback || !adminResponseText.trim()) return;
    
    setUpdatingStatus(true);
    try {
      await api.patch(`/feedback/admin/${selectedFeedback._id}`, {
        status: 'resolved',
        adminResponse: adminResponseText
      });
      
      // Refresh feedback list
      const res = await api.get('/feedback/admin/all');
      setFeedbacks(res.data);
      setSelectedFeedback(null);
      setAdminResponseText('');
      alert('Feedback marked as resolved and response sent.');
    } catch (err) {
      alert('Failed to update feedback');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading analytics...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Error: {error}</div>;

  const safeStats = {
    totalUsers: stats?.totalUsers ?? 0,
    activeUsers: stats?.activeUsers ?? 0,
    habitCompletionRate: stats?.habitCompletionRate ?? 0,
    avgGoalProgress: stats?.avgGoalProgress ?? 0,
    monthlyIncome: stats?.monthlyIncome ?? 0,
    monthlyExpense: stats?.monthlyExpense ?? 0
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header & Export */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Platform Analytics</h1>
        <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Download size={18} /> Export Report
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Total Users" value={safeStats.totalUsers} icon={<Users className="w-6 h-6 text-blue-500" />} />
        <KpiCard title="Active Users (30d)" value={safeStats.activeUsers} icon={<Users className="w-6 h-6 text-green-500" />} />
        <KpiCard title="Habit Completion Rate" value={`${safeStats.habitCompletionRate}%`} icon={<Target className="w-6 h-6 text-purple-500" />} />
        <KpiCard title="Avg Goal Progress" value={`${safeStats.avgGoalProgress}%`} icon={<TrendingUp className="w-6 h-6 text-orange-500" />} />
      </div>

      {/* Monthly Financial Activity */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <DollarSign size={20} className="text-blue-600" /> Monthly Financial Activity
        </h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Platform totals are nominal amounts and are not converted between users&apos; currencies.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Income</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{safeStats.monthlyIncome.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Expenses</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{safeStats.monthlyExpense.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Registered Users Table */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Users size={20} className="text-blue-600" /> Registered Users
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {users.map((user) => (
                <tr key={user._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{user.name}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    }`}>{user.role}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDeleteUser(user._id)}
                      disabled={user._id === currentUser?._id}
                      className={`p-2 rounded-lg transition-colors ${
                        user._id === currentUser?._id ? 'text-gray-300 cursor-not-allowed' : 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
                      }`}
                      title={user._id === currentUser?._id ? 'Cannot delete yourself' : 'Delete user'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <div className="text-center py-8 text-gray-500 dark:text-gray-400">No registered users found.</div>}
        </div>
      </div>

      {/* User Feedback Table */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 mt-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <MessageSquare size={20} className="text-blue-600" /> User Feedback & Complaints
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 uppercase">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {feedbacks.map(f => (
                <tr key={f._id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="p-3">{f.user?.email}</td>
                  <td className="p-3">{f.subject}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      f.status === 'new' ? 'bg-red-100 text-red-700' : 
                      f.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>{f.status}</span>
                  </td>
                  <td className="p-3">{new Date(f.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 text-right">
                    <button 
                      onClick={() => {
                        setSelectedFeedback(f);
                        setAdminResponseText(f.adminResponse || '');
                      }} 
                      disabled={f.status === 'resolved'}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        f.status === 'resolved' 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 cursor-default' 
                          : 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300'
                      }`}
                    >
                      {f.status === 'resolved' ? 'Responded' : 'Respond'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {feedbacks.length === 0 && <div className="text-center py-8 text-gray-500 dark:text-gray-400">No feedback submissions yet.</div>}
        </div>
      </div>

      {/* ✅ FEEDBACK RESPONSE PANEL */}
      {selectedFeedback && (
        <div className="mt-6 p-6 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl animate-in slide-in-from-bottom-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            Responding to: {selectedFeedback.subject}
          </h3>
          
          <div className="mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Original Message:</p>
            <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{selectedFeedback.message}</p>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Admin Response</label>
              <textarea
                value={adminResponseText}
                onChange={(e) => setAdminResponseText(e.target.value)}
                rows={3}
                placeholder="Type your response to the user here..."
                className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <select className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm">
                <option value="reviewing">Mark as Reviewing</option>
                <option value="resolved">Mark as Resolved</option>
              </select>
              
              <div className="flex gap-3">
                <button onClick={() => setSelectedFeedback(null)} className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">Cancel</button>
                <button 
                  onClick={handleUpdateFeedback}
                  disabled={updatingStatus || !adminResponseText.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {updatingStatus ? 'Sending...' : 'Send Response'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ title, value, icon }) {
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
      </div>
      <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-full">{icon}</div>
    </div>
  );
}