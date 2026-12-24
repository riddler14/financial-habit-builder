import { useEffect, useState } from 'react';
import api from '../lib/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, DollarSign, PiggyBank, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
export default function Wealth() {
  const [allSnapshots, setAllSnapshots] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('6M'); // Default to 6 months

  useEffect(() => {
    const fetchWealth = async () => {
      try {
        const res = await api.get('/wealth/growth');
        // Sort chronologically and format dates once
        const formatted = res.data
          .sort((a, b) => new Date(a.snapshotDate) - new Date(b.snapshotDate))
          .map(s => ({
            ...s,
            date: new Date(s.snapshotDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            timestamp: new Date(s.snapshotDate).getTime()
          }));
        setAllSnapshots(formatted);
      } catch (err) { console.error('Fetch error:', err); }
      finally { setLoading(false); }
    };
    fetchWealth();
  }, []);

  // Filter snapshots based on selected range
  useEffect(() => {
    if (!allSnapshots.length) return;
    
    const now = Date.now();
    const ranges = {
      '1M': 30 * 86400000,
      '3M': 90 * 86400000,
      '6M': 180 * 86400000,
      '1Y': 365 * 86400000,
      'ALL': Infinity
    };
    
    const cutoff = now - ranges[range];
    const filtered = range === 'ALL' 
      ? allSnapshots 
      : allSnapshots.filter(s => s.timestamp >= cutoff);
      
    setSnapshots(filtered);
  }, [range, allSnapshots]);

  if (loading) return <div className="flex items-center justify-center h-screen">Loading analytics...</div>;

  const latest = snapshots[snapshots.length - 1] || {};
  const first = snapshots[0] || {};
  const growth = latest.netWorth && first.netWorth && first.netWorth !== 0
    ? (((latest.netWorth - first.netWorth) / Math.abs(first.netWorth)) * 100).toFixed(1) 
    : 0;

  return (
    <div>
      <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Wealth Analytics</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">Track your net worth growth over time</p>
        </div>
        
        {/* Time Range Selector */}
        <div className="flex bg-white dark:bg-gray-800 rounded-lg border border-gray-200 p-1 shadow-sm">
          {['1M', '3M', '6M', '1Y', 'ALL'].map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                range === r 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:bg-gray-900'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </header>

      {/* Summary Cards */}
     {snapshots.length === 0 ? (
  <div className="bg-white dark:bg-gray-800 p-12 rounded-xl shadow-sm border border-dashed border-gray-300 text-center mb-8">
    <DollarSign size={48} className="mx-auto text-gray-300 mb-4" />
    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Wealth Data Yet</h3>
    <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
      Your net worth tracking starts after you log transactions and savings. 
      Add your first expense or contribution to begin building your financial history.
    </p>
    <div className="flex justify-center gap-4 flex-wrap">
      <Link to="/expenses" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
        Log an Expense
      </Link>
      <Link to="/goals" className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:bg-gray-900 transition-colors">
        Set a Savings Goal
      </Link>
    </div>
  </div>
) : (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3 mb-2">
        <DollarSign size={20} className="text-blue-600" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Current Net Worth</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">${latest.netWorth.toLocaleString()}</p>
    </div>
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3 mb-2">
        <TrendingUp size={20} className={growth >= 0 ? 'text-green-600' : 'text-red-600'} />
        <p className="text-sm text-gray-500 dark:text-gray-400">Period Growth</p>
      </div>
      <p className={`text-2xl font-bold ${growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
        {growth >= 0 ? '+' : ''}{growth}%
      </p>
    </div>
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3 mb-2">
        <PiggyBank size={20} className="text-purple-600" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Total Savings</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">${latest.totalSavings.toLocaleString()}</p>
    </div>
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3 mb-2">
        <Briefcase size={20} className="text-orange-600" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Investments</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">${latest.totalInvestments.toLocaleString()}</p>
    </div>
    </div>
)}

      {/* Net Worth Growth Chart */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Net Worth Growth ({range})</h2>
        {snapshots.length === 0 ? (
          <p className="text-center text-gray-500 dark:text-gray-400 py-12">No wealth data available for this period</p>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={snapshots}>
              <defs>
                <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#9ca3af" />
              <YAxis tickFormatter={(val) => `$${val.toLocaleString()}`} tick={{fontSize: 12}} stroke="#9ca3af" />
              <Tooltip 
                formatter={(value) => [`$${value.toLocaleString()}`, 'Net Worth']}
                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
              />
              <Area 
                type="monotone" 
                dataKey="netWorth" 
                stroke="#2563eb" 
                strokeWidth={2}
                fill="url(#netWorthGradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Savings vs Investments Breakdown */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Asset Composition ({range})</h2>
        {snapshots.length === 0 ? (
          <p className="text-center text-gray-500 dark:text-gray-400 py-12">No data available</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={snapshots}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#9ca3af" />
              <YAxis tickFormatter={(val) => `$${val.toLocaleString()}`} tick={{fontSize: 12}} stroke="#9ca3af" />
              <Tooltip formatter={(value, name) => [`$${value.toLocaleString()}`, name === 'totalSavings' ? 'Savings' : 'Investments']} />
              <Line type="monotone" dataKey="totalSavings" stroke="#7c3aed" strokeWidth={2} dot={false} name="totalSavings" />
              <Line type="monotone" dataKey="totalInvestments" stroke="#ea580c" strokeWidth={2} dot={false} name="totalInvestments" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}