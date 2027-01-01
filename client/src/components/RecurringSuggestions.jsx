import { useState } from 'react';
import api from '../lib/api';
import { Repeat, Check, X, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';

export default function RecurringSuggestions({ suggestions, onDismiss }) {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [dismissing, setDismissing] = useState(null);

  const handleAccept = async (suggestion) => {
    try {
      await api.post('/transactions', {
        type: 'expense',
        amount: suggestion.amount,
        category: suggestion.category,
        description: suggestion.description,
        date: new Date(suggestion.nextDue)
      });
      onDismiss(suggestion);
    } catch (err) { alert('Failed to add transaction'); }
  };

  const handleDismiss = (suggestion) => {
    setDismissing(suggestion.description);
    setTimeout(() => {
      onDismiss(suggestion);
      setDismissing(null);
    }, 300);
  };

  if (!suggestions.length) return null;

  return (
    <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 dark:border-gray-700">
      <div className="flex items-center gap-2 mb-4">
        <Repeat size={20} className="text-purple-600" />
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Detected Recurring Expenses</h2>
        <span className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">{suggestions.length}</span>
      </div>
      
      <div className="space-y-3">
        {suggestions.map((s, idx) => (
          <div 
            key={`${s.description}-${idx}`} 
            className={`flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-100 transition-all ${
              dismissing === s.description ? 'opacity-0 scale-95' : 'opacity-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <Calendar size={18} className="text-purple-600 shrink-0" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white capitalize">{s.description}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {formatCurrency(s.amount, currency)} • {s.frequency} • Next: {new Date(s.nextDue).toLocaleDateString()}
                </p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => handleAccept(s)}
                className="px-3 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex items-center gap-1"
              >
                <Check size={12} /> Add
              </button>
              <button 
                onClick={() => handleDismiss(s)}
                className="px-3 py-1.5 bg-gray-200 text-gray-700 text-xs rounded hover:bg-gray-300 flex items-center gap-1"
              >
                <X size={12} /> Ignore
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}