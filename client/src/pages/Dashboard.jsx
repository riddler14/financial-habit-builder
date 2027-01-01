import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { AlertCircle, Bell, CheckCircle, MessageSquare, Send } from 'lucide-react';
import AuthWarningBanner from '../components/AuthWarningBanner';
import FinancialProfileSettings from '../components/FinancialProfileSettings';
import { formatCurrency } from '../lib/formatCurrency';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

// ✅ PREMIUM CARD CLASS
const premiumCardClass = `
  bg-white dark:bg-gray-800 
  p-6 rounded-xl 
  shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] dark:shadow-none
  border-t-4 border-t-blue-500/20 dark:border-t-transparent
  border border-gray-300 dark:border-gray-700
  hover:shadow-[0_8px_30px_-6px_rgba(0,0,0,0.15)] dark:hover:shadow-lg
  hover:-translate-y-0.5
  transition-all duration-300 ease-out
`;

export default function Dashboard() {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [summary, setSummary] = useState(null);
  const [habits, setHabits] = useState([]);
  const [goals, setGoals] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cookieWarning, setCookieWarning] = useState(null);

  // ✅ FEEDBACK FORM STATE
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [myFeedbacks, setMyFeedbacks] = useState([]);

  useEffect(() => {
  // Check if user logged in via memory token (Brave fallback)
  const hasMemoryToken = localStorage.getItem('_brave_memory_token'); // Optional: mark memory tokens
  
  if (hasMemoryToken || !document.cookie.includes('token=')) {
    setCookieWarning(
      'Brave Shields or strict privacy settings are blocking cookies. Your session will work until you close this tab. For persistent login, allow cookies for this site in Brave Shields.'
    );
  }
}, []);

  useEffect(() => {
  const fetchMyFeedback = async () => {
    try {
      const res = await api.get('/feedback/my-feedback');
      setMyFeedbacks(res.data);
    } catch (err) { console.error('Failed to fetch my feedback:', err); }
  };
  if (user) fetchMyFeedback();
}, [user]);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [txRes, habRes, goalRes, reminderRes] = await Promise.all([
          api.get('/transactions/summary?period=monthly'),
          api.get('/habits'),
          api.get('/savings-goals'),
          api.get('/habits/reminders')
        ]);
        setSummary(txRes.data);
        setHabits(habRes.data);
        setGoals(goalRes.data);
        setReminders(reminderRes.data);
      } catch (err) { console.error('Dashboard fetch error:', err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  // ✅ HANDLE FEEDBACK SUBMISSION
  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/feedback', { subject: feedbackSubject, message: feedbackMessage });
      setFeedbackSubmitted(true);
      setFeedbackSubject('');
      setFeedbackMessage('');
      setTimeout(() => setFeedbackSubmitted(false), 5000); // Reset after 5s
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send feedback');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading dashboard...</div>;

  const totalIncome = summary?.filter(t => t._id.type === 'income').reduce((sum, t) => sum + t.totalAmount, 0) || 0;
  const totalExpense = summary?.filter(t => t._id.type === 'expense').reduce((sum, t) => sum + t.totalAmount, 0) || 0;
  const netSavings = totalIncome - totalExpense;
  
  const activeGoalCommitment = goals
    .filter(g => g.status === 'active')
    .reduce((sum, g) => sum + ((g.targetAmount - g.currentAmount) / 12), 0);
  
  const safeToSpend = Math.max(0, netSavings - activeGoalCommitment);

  const expenseData = summary
    ?.filter(t => t._id.type === 'expense')
    .map(t => ({ name: t._id.category, value: t.totalAmount }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6) || [];

  return (
    <div className="min-h-screen bg-gray-200 dark:bg-gray-900 transition-colors duration-200 pb-20">
      
      {/* HABIT REMINDER BANNER */}
      {reminders.length > 0 && (
        <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 rounded-r-lg animate-in slide-in-from-top-2">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                {reminders.length} Habit{reminders.length !== 1 ? 's' : ''} Due Today
              </h3>
              <ul className="space-y-1">
                {reminders.map(r => (
                  <li key={r.id} className="text-sm text-blue-800 dark:text-blue-200 flex items-center gap-2">
                    <CheckCircle size={14} className="flex-shrink-0" />
                    {r.message}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      <AuthWarningBanner 
  message={cookieWarning} 
  onDismiss={() => setCookieWarning(null)} 
/>

      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Welcome back, {user?.name}</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-1">Here's your financial overview for this month</p>
      </header>

      {/* Summary Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className={premiumCardClass}>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Income</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{formatCurrency(totalIncome, currency)}</p>
        </div>
        
        <div className={premiumCardClass}>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Expenses</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatCurrency(totalExpense, currency)}</p>
        </div>
        
        <div className={`${premiumCardClass} relative overflow-hidden`}>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-2">
            Safe to Spend <AlertCircle size={14} className="text-blue-500 dark:text-blue-400" />
          </p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {formatCurrency(safeToSpend, currency)}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">After goals & expenses</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className={`lg:col-span-1 ${premiumCardClass}`}>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Spending Breakdown</h2>
          {expenseData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No expenses this month</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={expenseData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value" stroke="none">
                    {expenseData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value) => [formatCurrency(value, currency), 'Amount']}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              
              <div className="mt-4 space-y-2">
                {expenseData.map((entry, index) => (
                  <div key={entry.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span className="text-gray-600 dark:text-gray-300 capitalize">{entry.name}</span>
                    </div>
                    <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(entry.value, currency)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            { to: '/expenses', title: 'Expense Tracker', desc: 'Log and categorize transactions' },
            { to: '/habits', title: 'Habit Tracker', desc: `${habits.length} active habits • Best streak: ${Math.max(...habits.map(h => h.streak), 0)} days` },
            { to: '/goals', title: 'Savings Goals', desc: `${goals.length} goals • ${goals.filter(g => g.status === 'active').length} active` },
            { to: '/wealth', title: 'Wealth Analytics', desc: 'Track net worth growth over time' }
          ].map((item) => (
            <Link 
              key={item.to} 
              to={item.to} 
              className={`${premiumCardClass} group cursor-pointer`}
            >
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{item.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{item.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      <FinancialProfileSettings />

      {/* ✅ NEW: USER FEEDBACK SECTION - PRD COMPLIANT */}
      <div className={`${premiumCardClass} max-w-2xl mx-auto`}>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <MessageSquare size={20} className="text-blue-600" /> Send Feedback or Report Issue
        </h3>
        
        {feedbackSubmitted ? (
          <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 p-4 rounded-lg flex items-center gap-2">
            <CheckCircle size={20} /> Thank you! Your feedback has been received.
          </div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <input
              type="text"
              placeholder="Subject (e.g., Bug Report, Feature Request)"
              value={feedbackSubject}
              onChange={(e) => setFeedbackSubject(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white"
            />
            <textarea
              placeholder="Describe your issue or suggestion in detail..."
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              required
              rows={3}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white resize-none"
            />
            <button 
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors ml-auto"
            >
              <Send size={16} /> Submit Feedback
            </button>
          </form>
        )}
      </div>
        {myFeedbacks.length > 0 && (
  <div className={`${premiumCardClass} max-w-2xl mx-auto mt-6`}>
    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
      <MessageSquare size={20} className="text-blue-600" /> My Feedback History
    </h3>
    
    <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
      {myFeedbacks.map(fb => (
        <div key={fb._id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
          <div className="flex items-start justify-between mb-2">
            <span className="font-medium text-gray-900 dark:text-white">{fb.subject}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              fb.status === 'resolved' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
              fb.status === 'reviewing' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' :
              'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
            }`}>
              {fb.status.charAt(0).toUpperCase() + fb.status.slice(1)}
            </span>
          </div>
          
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{fb.message}</p>
          
          {/* ✅ SHOW ADMIN RESPONSE IF EXISTS */}
          {fb.adminResponse && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md border-l-4 border-blue-500">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1">Admin Response:</p>
              <p className="text-sm text-blue-800 dark:text-blue-200 whitespace-pre-wrap">{fb.adminResponse}</p>
              <p className="text-xs text-blue-500 dark:text-blue-400 mt-1">
                Responded on {new Date(fb.updatedAt).toLocaleDateString()}
              </p>
            </div>
          )}
          
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
            Submitted: {new Date(fb.createdAt).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  </div>
)}
    </div>
  );
}