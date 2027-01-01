import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Save, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';

const CATEGORIES = ['food', 'transport', 'rent', 'utilities', 'entertainment', 'healthcare', 'other'];

export default function BudgetSettings() {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [limitValue, setLimitValue] = useState('');

  useEffect(() => { fetchBudgets(); }, []);

  const fetchBudgets = async () => {
    try {
      const res = await api.get('/budgets');
      setBudgets(res.data);
    } catch (err) { console.error('Fetch budgets error:', err); }
    finally { setLoading(false); }
  };

  const handleSave = async (category) => {
    try {
      await api.post('/budgets', { category, monthlyLimit: parseFloat(limitValue) });
      setEditing(null);
      fetchBudgets();
    } catch (err) { alert(err.response?.data?.error || 'Failed to save budget'); }
  };

  const getBudgetForCategory = (cat) => budgets.find(b => b.category === cat);

  if (loading) return <div className="p-4 text-gray-500 dark:text-gray-400">Loading budgets...</div>;

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-8">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Monthly Budget Limits</h2>
      <div className="space-y-4">
        {CATEGORIES.map(cat => {
          const budget = getBudgetForCategory(cat);
          const isEditing = editing === cat;
          
          return (
            <div key={cat} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="w-32 capitalize font-medium text-gray-700 dark:text-gray-300">{cat}</div>
              
              {isEditing ? (
                <div className="flex gap-2 flex-1">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={limitValue}
                    onChange={e => setLimitValue(e.target.value)}
                    className="flex-1 border rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Enter limit"
                    autoFocus
                  />
                  <button onClick={() => handleSave(cat)} className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700 flex items-center gap-1">
                    <Save size={14} /> Save
                  </button>
                  <button onClick={() => setEditing(null)} className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300">Cancel</button>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {budget ? `${formatCurrency(budget.monthlyLimit, currency)} / mo` : 'No limit set'}
                  </span>
                 <button className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium">
  {budget ? 'Edit' : 'Set Limit'}
</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}