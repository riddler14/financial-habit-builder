import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';
import { Plus, Trash2, DollarSign, Target, Calendar } from 'lucide-react';

export default function Goals() {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [contributeId, setContributeId] = useState(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [formData, setFormData] = useState({ name: '', targetAmount: '', deadline: '', category: 'other' });

  useEffect(() => { fetchGoals(); }, []);

  const fetchGoals = async () => {
    try {
      const res = await api.get('/savings-goals');
      setGoals(res.data);
    } catch (err) { console.error('Fetch error:', err); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/savings-goals', {
        ...formData,
        targetAmount: parseFloat(formData.targetAmount),
        deadline: formData.deadline ? new Date(formData.deadline) : undefined
      });
      setShowForm(false);
      setFormData({ name: '', targetAmount: '', deadline: '', category: 'other' });
      fetchGoals();
    } catch (err) { alert(err.response?.data?.error || 'Failed to create goal'); }
  };

  const handleContribute = async (id) => {
    if (!contributeAmount || parseFloat(contributeAmount) <= 0) return;
    try {
      const res = await api.put(`/savings-goals/${id}/contribute`, { amount: parseFloat(contributeAmount) });
      setGoals(prev => prev.map(g => g._id === id ? res.data : g));
      setContributeId(null);
      setContributeAmount('');
    } catch (err) { alert('Contribution failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this savings goal?')) return;
    try {
      await api.delete(`/savings-goals/${id}`);
      setGoals(prev => prev.filter(g => g._id !== id));
    } catch (err) { alert('Delete failed'); }
  };

  const getProgress = (goal) => Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));

  // NEW: Calculate projected completion date based on contribution velocity
  const getProjection = (goal) => {
    if (!goal.createdAt || !goal.currentAmount || goal.currentAmount >= goal.targetAmount) return null;
    
    const daysActive = Math.max(1, Math.floor((Date.now() - new Date(goal.createdAt).getTime()) / (1000 * 60 * 60 * 24)));
    const dailyRate = goal.currentAmount / daysActive;
    const remaining = goal.targetAmount - goal.currentAmount;
    const daysToComplete = Math.ceil(remaining / dailyRate);
    
    const projectedDate = new Date();
    projectedDate.setDate(projectedDate.getDate() + daysToComplete);
    
    return {
      date: projectedDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      daysLeft: daysToComplete,
      monthlyRate: Math.round(dailyRate * 30.44) // Average days per month
    };
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  return (
    <div>
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Savings Goals</h1>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
          <Plus size={18} /> {showForm ? 'Cancel' : 'New Goal'}
        </button>
      </header>

      {/* Add Goal Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <input type="text" placeholder="Goal name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="border rounded px-3 py-2" />
          <input type="number" step="0.01" placeholder="Target amount" required value={formData.targetAmount} onChange={e => setFormData({...formData, targetAmount: e.target.value})} className="border rounded px-3 py-2" />
          <input type="date" value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} className="border rounded px-3 py-2" />
          <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="border rounded px-3 py-2">
            {['emergency','vacation','education','home','retirement','other'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="submit" className="md:col-span-4 bg-green-600 text-white py-2 rounded hover:bg-green-700">Create Goal</button>
        </form>
      )}

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.length === 0 ? (
          <p className="col-span-full text-center text-gray-500 dark:text-gray-400 py-12">No savings goals yet. Set your first financial target!</p>
        ) : (
          goals.map(goal => {
            const progress = getProgress(goal);
            const isCompleted = goal.status === 'completed' || progress >= 100;
            const projection = getProjection(goal);
            
            return (
              <div key={goal._id} className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border transition-all ${
  isCompleted 
    ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20' 
    : 'border-gray-100 dark:border-gray-700'
}`}>
  {/* Header */}
  <div className="flex justify-between items-start mb-4">
    <div className="flex items-center gap-2">
      <Target size={20} className={isCompleted ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'} />
      <h3 className="font-semibold text-gray-900 dark:text-white">{goal.name}</h3>
    </div>
    <button onClick={() => handleDelete(goal._id)} className="text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400">
      <Trash2 size={16} />
    </button>
  </div>

  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize mb-3">
    {goal.category}{goal.deadline ? ` • Due ${new Date(goal.deadline).toLocaleDateString()}` : ''}
  </p>

  {/* Progress Bar */}
  <div className="mb-4">
    <div className="flex justify-between text-sm mb-1">
      <span className="text-gray-600 dark:text-gray-300">{formatCurrency(goal.currentAmount, currency)}</span>
      <span className="text-gray-600 dark:text-gray-300">{formatCurrency(goal.targetAmount, currency)}</span>
    </div>
    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
      <div 
        className={`h-2.5 rounded-full transition-all duration-500 ${isCompleted ? 'bg-green-500' : 'bg-blue-500'}`}
        style={{ width: `${progress}%` }}
      ></div>
    </div>
    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">{progress}% complete</p>
  </div>

  {/* FIXED: Projection Card Dark Mode */}
  {!isCompleted && projection && (
    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 mb-4 flex items-start gap-2 border border-blue-100 dark:border-blue-800">
      <Calendar size={16} className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
      <div className="text-xs text-blue-800 dark:text-blue-300">
        <p className="font-medium">Projected Completion</p>
        <p>{projection.date} ({projection.daysLeft} days)</p>
        <p className="text-blue-600 dark:text-blue-400 mt-0.5">At ~{formatCurrency(projection.monthlyRate, currency)}/mo</p>
      </div>
    </div>
  )}

  {/* FIXED: Contribute Button Dark Mode */}
  {contributeId === goal._id ? (
    <div className="flex gap-2">
      <input 
        type="number" 
        step="0.01" 
        placeholder="Amount" 
        value={contributeAmount}
        onChange={e => setContributeAmount(e.target.value)}
        className="flex-1 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2 text-sm"
        autoFocus
      />
      <button onClick={() => handleContribute(goal._id)} className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 flex items-center gap-1">
        <DollarSign size={14} /> Add
      </button>
      <button onClick={() => setContributeId(null)} className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-2 rounded text-sm hover:bg-gray-300 dark:hover:bg-gray-600">Cancel</button>
    </div>
  ) : (
    <button 
      onClick={() => setContributeId(goal._id)}
      disabled={isCompleted}
      className={`w-full py-2 rounded-lg flex items-center justify-center gap-2 font-medium transition-colors ${
        isCompleted 
          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 cursor-default' 
          : 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-800'
      }`}
    >
      <DollarSign size={16} /> {isCompleted ? 'Goal Completed!' : 'Contribute Funds'}
    </button>
  )}
</div>
            );
          })
        )}
      </div>
    </div>
  );
}