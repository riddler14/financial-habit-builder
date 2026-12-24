import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, DollarSign, Tag, FileText } from 'lucide-react';
import api from '../lib/api';

export default function QuickAddFab() {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    amount: '', category: 'food', description: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || parseFloat(formData.amount) <= 0) return;
    
    setLoading(true);
    try {
      await api.post('/transactions', {
        type: 'expense',
        amount: parseFloat(formData.amount),
        category: formData.category,
        description: formData.description || `${formData.category} expense`,
        date: new Date().toISOString()
      });
      
      setFormData({ amount: '', category: 'food', description: '' });
      setIsOpen(false);
      window.location.reload(); 
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* ✅ ADDED data-testid FOR TESTING */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[9998] transition-opacity duration-200"
          data-testid="modal-backdrop"
          onClick={() => setIsOpen(false)}
        />
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ${
          isOpen 
            ? 'bg-red-500 rotate-45 hover:bg-red-600' 
            : 'bg-blue-600 hover:bg-blue-700 hover:scale-110'
        }`}
        aria-label={isOpen ? 'Close quick add' : 'Quick add expense'}
      >
        <Plus size={28} className="text-white" />
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-6 z-[9999] w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-5 animate-in slide-in-from-bottom-4 fade-in duration-200">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-blue-600" /> Quick Expense
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                required
                value={formData.amount}
                onChange={e => setFormData({...formData, amount: e.target.value})}
                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                autoFocus
              />
            </div>
            
            <div className="relative">
              <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value})}
                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
              >
                {['food','transport','rent','utilities','entertainment','healthcare','other'].map(c => (
                  <option key={c} value={c} className="capitalize">{c}</option>
                ))}
              </select>
            </div>
            
            <div className="relative">
              <FileText size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Description (optional)"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {loading ? 'Adding...' : 'Add Expense'}
            </button>
          </form>
          
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-3 text-center">
            Logged as today's expense • <button onClick={() => navigate('/expenses')} className="text-blue-500 hover:underline">View all</button>
          </p>
        </div>
      )}
    </>
  );
}