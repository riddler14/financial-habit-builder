import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';
import BudgetSettings from '../components/BudgetSettings';
import RecurringSuggestions from '../components/RecurringSuggestions';
import { AlertTriangle, Download } from 'lucide-react'; // Merged imports

export default function Expenses() {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [incomeSources, setIncomeSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ type: '', category: '' });
  const [showForm, setShowForm] = useState(false);
  const [recurringSuggestions, setRecurringSuggestions] = useState([]);
  const [formData, setFormData] = useState({
    type: 'expense', amount: '', category: 'food', description: '', source: '', date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => { 
    fetchTransactions(); 
    fetchBudgets();
  }, [filter]);

  useEffect(() => {
    api.get('/profile')
      .then(({ data }) => setIncomeSources(data.incomeSources || []))
      .catch((err) => console.error('Fetch income sources error:', err));
  }, []);

  const fetchTransactions = async () => {
    try {
      const params = new URLSearchParams(filter).toString();
      const res = await api.get(`/transactions?${params}&limit=50`);
      setTransactions(res.data.transactions);
      setRecurringSuggestions(res.data.recurringSuggestions || []);
    } catch (err) { console.error('Fetch error:', err); }
    finally { setLoading(false); }
  };

  const fetchBudgets = async () => {
    try {
      const res = await api.get('/budgets');
      setBudgets(res.data);
    } catch (err) { console.error('Fetch budgets error:', err); }
  };

  const handleDismissSuggestion = (suggestion) => {
    setRecurringSuggestions(prev => prev.filter(s => s.description !== suggestion.description));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/transactions', {
        ...formData,
        amount: parseFloat(formData.amount),
        date: new Date(formData.date)
      });
      setShowForm(false);
      setFormData({ type: 'expense', amount: '', category: 'food', description: '', source: '', date: new Date().toISOString().split('T')[0] });
      fetchTransactions();
      fetchBudgets();
    } catch (err) { alert(err.response?.data?.error || 'Failed to add transaction'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      setTransactions(prev => prev.filter(t => t._id !== id));
      fetchBudgets();
      fetchTransactions();
    } catch (err) { alert('Delete failed'); }
  };

  // NEW: Blob-based export handler for reliable auth
  const handleExport = async () => {
    try {
      const res = await api.get('/transactions/export?format=csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `finhabit_transactions_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed. Please try again.');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  const overBudgetCategories = budgets.filter(b => b.percentUsed >= 80).map(b => b.category);

  return (
    <div>
      <header className="flex flex-wrap gap-4 justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Expense Tracker</h1>
        <div className="flex gap-3">
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            {showForm ? 'Cancel' : '+ Add Transaction'}
          </button>
          
          {/* FIXED: Added dark:hover:bg-gray-700 and proper base styles */}
          <button 
            onClick={handleExport}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors duration-150"
          >
            <Download size={18} /> Export CSV
          </button>
        </div>
      </header>

      {/* BUDGET WARNING BANNER */}
      {overBudgetCategories.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 dark:border-yellow-600 p-4 rounded-lg mb-6 flex items-start gap-3">
          <AlertTriangle size={20} className="text-yellow-600 dark:text-yellow-500 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-yellow-800 dark:text-yellow-400">Budget Warning</p>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              You've used 80%+ of your budget for: <span className="font-semibold">{overBudgetCategories.join(', ')}</span>. 
              Consider reducing spending in these categories.
            </p>
          </div>
        </div>
      )}

      <BudgetSettings onBudgetUpdate={fetchBudgets} />
      <RecurringSuggestions suggestions={recurringSuggestions} onDismiss={handleDismissSuggestion} />

      {/* Add Transaction Form - CLEANED UP DUPLICATE CLASSES */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6 grid grid-cols-1 md:grid-cols-6 gap-4">
          <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value, source: ''})} className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <input type="number" step="0.01" placeholder="Amount" required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2" />
          <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2">
            {['food','transport','rent','utilities','entertainment','healthcare','salary','freelance','investment','other'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="text" placeholder="Description" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2" />
          {formData.type === 'income' && (
            <>
              <input
                type="text"
                list="income-source-options"
                maxLength={100}
                placeholder="Income source"
                value={formData.source}
                onChange={e => setFormData({ ...formData, source: e.target.value })}
                className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2"
              />
              <datalist id="income-source-options">
                {incomeSources.map(source => <option key={source._id || source.source} value={source.source} />)}
              </datalist>
            </>
          )}
          <input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2" />
          <button type="submit" className="md:col-span-6 bg-green-600 text-white py-2 rounded hover:bg-green-700 transition-colors">Save Transaction</button>
        </form>
      )}

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <select 
          value={filter.type} 
          onChange={e => setFilter({...filter, type: e.target.value})} 
          className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-200 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
        >
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        
        <select 
          value={filter.category} 
          onChange={e => setFilter({...filter, category: e.target.value})} 
          className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-200 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
        >
          <option value="">All Categories</option>
          {['food','transport','rent','utilities','entertainment','healthcare','salary','freelance','investment','other'].map(c => (
            <option key={c} value={c} className="bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-200">
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Transactions List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-x-auto">
        {transactions.length === 0 ? (
          <p className="p-6 text-gray-500 dark:text-gray-400 text-center">No transactions found</p>
        ) : (
          <table className="w-full min-w-[48rem]">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Source</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {transactions.map(t => (
                <tr 
                  key={t._id} 
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-150"
                >
                  <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-200">
                    {new Date(t.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      t.type === 'income' 
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                        : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                    }`}>
                      {t.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 capitalize">{t.category}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-200">{t.description || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{t.source || '-'}</td>
                  <td className={`px-6 py-4 text-sm font-medium text-right ${
                    t.type === 'income' 
                      ? 'text-green-600 dark:text-green-400' 
                      : 'text-red-600 dark:text-red-400'
                  }`}>
                    {formatCurrency(t.amount, currency)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDelete(t._id)} 
                      className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm font-medium transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}