import { useEffect, useState } from 'react';
import api from '../lib/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, DollarSign, PiggyBank, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';

const emptyBalances = {
  totalSavings: '',
  totalInvestments: '',
  otherAssets: '',
  totalLiabilities: '',
};

const formatSnapshot = (snapshot) => ({
  ...snapshot,
  date: new Date(snapshot.snapshotDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  timestamp: new Date(snapshot.snapshotDate).getTime(),
});

export default function Wealth() {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [allSnapshots, setAllSnapshots] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [balances, setBalances] = useState(emptyBalances);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [range, setRange] = useState('6M'); // Default to 6 months

  useEffect(() => {
    const fetchWealth = async () => {
      try {
        const res = await api.get('/wealth/growth');
        const formatted = res.data
          .sort((a, b) => new Date(a.snapshotDate) - new Date(b.snapshotDate))
          .map(formatSnapshot);
        setAllSnapshots(formatted);
        const latest = formatted.at(-1);
        if (latest) {
          setBalances({
            totalSavings: String(latest.totalSavings),
            totalInvestments: String(latest.totalInvestments),
            otherAssets: String(latest.otherAssets || 0),
            totalLiabilities: String(latest.totalLiabilities),
          });
        }
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err.response?.data?.error || 'Could not load your wealth history.');
      }
      finally { setLoading(false); }
    };
    fetchWealth();
  }, []);

  useEffect(() => {
    if (!allSnapshots.length) {
      setSnapshots([]);
      return;
    }
    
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

  const handleSaveBalances = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const payload = Object.fromEntries(
        Object.entries(balances).map(([key, value]) => [key, Number(value)])
      );
      const { data } = await api.post('/wealth/snapshot', payload);
      const formatted = formatSnapshot(data);
      setAllSnapshots((existing) => [
        ...existing.filter(snapshot =>
          new Date(snapshot.snapshotDate).toISOString().slice(0, 10) !==
          new Date(data.snapshotDate).toISOString().slice(0, 10)
        ),
        formatted,
      ].sort((a, b) => a.timestamp - b.timestamp));
      setBalances({
        totalSavings: String(data.totalSavings),
        totalInvestments: String(data.totalInvestments),
        otherAssets: String(data.otherAssets),
        totalLiabilities: String(data.totalLiabilities),
      });
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save your balances.');
    } finally {
      setSaving(false);
    }
  };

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

      <form onSubmit={handleSaveBalances} className="mb-8 rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Record your current balances</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            These totals come from your entries, not estimates based on transactions. Updating again today replaces today&apos;s snapshot.
          </p>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">{error}</p>}
        {saved && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-300">Balances saved.</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['totalSavings', 'Savings'],
            ['totalInvestments', 'Investments'],
            ['otherAssets', 'Other assets'],
            ['totalLiabilities', 'Liabilities'],
          ].map(([key, label]) => (
            <label key={key} className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {label}
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={balances[key]}
                onChange={(event) => {
                  setBalances({ ...balances, [key]: event.target.value });
                  setSaved(false);
                }}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </label>
          ))}
        </div>
        <button type="submit" disabled={saving} className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? 'Saving...' : 'Save today’s balances'}
        </button>
      </form>

      {/* Summary Cards */}
     {snapshots.length === 0 ? (
  <div className="bg-white dark:bg-gray-800 p-12 rounded-xl shadow-sm border border-dashed border-gray-300 text-center mb-8">
    <DollarSign size={48} className="mx-auto text-gray-300 mb-4" />
    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Wealth Data Yet</h3>
    <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
      Your chart begins with the balances you record above. Add a snapshot today and update it over time to track real net worth growth.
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
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3 mb-2">
        <DollarSign size={20} className="text-blue-600" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Current Net Worth</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(latest.netWorth, currency)}</p>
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
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(latest.totalSavings, currency)}</p>
    </div>
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3 mb-2">
        <Briefcase size={20} className="text-orange-600" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Investments</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(latest.totalInvestments, currency)}</p>
    </div>
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Total Assets</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(latest.totalAssets, currency)}</p>
    </div>
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Liabilities</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(latest.totalLiabilities, currency)}</p>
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
              <YAxis tickFormatter={(val) => formatCurrency(val, currency)} tick={{fontSize: 12}} stroke="#9ca3af" />
              <Tooltip 
                formatter={(value) => [formatCurrency(value, currency), 'Net Worth']}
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
              <YAxis tickFormatter={(val) => formatCurrency(val, currency)} tick={{fontSize: 12}} stroke="#9ca3af" />
              <Tooltip formatter={(value, name) => [formatCurrency(value, currency), name === 'totalSavings' ? 'Savings' : 'Investments']} />
              <Line type="monotone" dataKey="totalSavings" stroke="#7c3aed" strokeWidth={2} dot={false} name="totalSavings" />
              <Line type="monotone" dataKey="totalInvestments" stroke="#ea580c" strokeWidth={2} dot={false} name="totalInvestments" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}