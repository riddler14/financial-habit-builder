import { useEffect, useState } from 'react';
import api from '../lib/api';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import HabitHeatmap from '../components/HabitHeatmap';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';

const getPeriodStart = (value, frequency) => {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);

  if (frequency === 'weekly') {
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  } else if (frequency === 'monthly') {
    date.setUTCDate(1);
  }

  return date.getTime();
};

export default function Habits() {
  const { user } = useAuth();
  const currency = user?.financialProfile?.currency || 'USD';
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', frequency: 'daily', targetAmount: '' });

  useEffect(() => { fetchHabits(); }, []);

  const fetchHabits = async () => {
    try {
      const res = await api.get('/habits');
      setHabits(res.data);
    } catch (err) { console.error('Fetch error:', err); }
    finally { setLoading(false); }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.put(`/habits/${id}/toggle`);
      setHabits(prev => prev.map(h => h._id === id ? res.data : h));
    } catch (err) { alert('Failed to update habit'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/habits', {
        ...formData,
        targetAmount: formData.targetAmount ? parseFloat(formData.targetAmount) : undefined
      });
      setShowForm(false);
      setFormData({ name: '', frequency: 'daily', targetAmount: '' });
      fetchHabits();
    } catch (err) { alert(err.response?.data?.error || 'Failed to create habit'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this habit?')) return;
    try {
      await api.delete(`/habits/${id}`);
      setHabits(prev => prev.filter(h => h._id !== id));
    } catch (err) { alert('Delete failed'); }
  };

  const isCompletedThisPeriod = (habit) => {
    if (!habit.lastCompleted) return false;
    return getPeriodStart(habit.lastCompleted, habit.frequency) ===
      getPeriodStart(new Date(), habit.frequency);
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  return (
    <div>
      {/* Header with Create Button */}
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Habit Tracker</h1>
        <button 
          onClick={() => setShowForm(!showForm)} 
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 transition-colors"
        >
          <Plus size={18} /> {showForm ? 'Cancel' : 'New Habit'}
        </button>
      </header>

      {/* Add Habit Form */}
      {/* Add Habit Form - FIXED DARK MODE INPUTS */}
{showForm && (
  <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
    <input 
      type="text" 
      placeholder="Habit name (e.g., Read 30 mins)" 
      required 
      value={formData.name} 
      onChange={e => setFormData({...formData, name: e.target.value})} 
      className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none placeholder-gray-400 dark:placeholder-gray-500" 
    />
    <select 
      value={formData.frequency} 
      onChange={e => setFormData({...formData, frequency: e.target.value})} 
      className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
    >
      <option value="daily">Daily</option>
      <option value="weekly">Weekly</option>
      <option value="monthly">Monthly</option>
    </select>
    <input 
      type="number" 
      step="0.01" 
      placeholder="Target amount (optional)" 
      value={formData.targetAmount} 
      onChange={e => setFormData({...formData, targetAmount: e.target.value})} 
      className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none placeholder-gray-400 dark:placeholder-gray-500" 
    />
    <button type="submit" className="bg-green-600 text-white py-2 rounded hover:bg-green-700 font-medium transition-colors">Create Habit</button>
  </form>
)}

      {/* Active Habits Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {habits.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-gray-800 p-12 rounded-xl border border-dashed border-gray-300 text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-4">No habits tracked yet</p>
            <button onClick={() => setShowForm(true)} className="text-blue-600 font-medium hover:underline">Create your first habit →</button>
          </div>
        ) : (
          habits.map(habit => {
            const completed = isCompletedThisPeriod(habit);
            const completedToday = habit.lastCompleted &&
              habit.lastCompleted.split('T')[0] === new Date().toISOString().split('T')[0];
            const completionLabel = habit.frequency === 'daily'
              ? 'Completed Today'
              : habit.frequency === 'weekly'
                ? 'Completed This Week'
                : 'Completed This Month';
            const streakUnit = habit.frequency === 'daily'
              ? 'days'
              : habit.frequency === 'weekly'
                ? 'weeks'
                : 'months';
            return (
              <div key={habit._id} className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border transition-all ${completed ? 'border-green-300 bg-green-50/50' : 'border-gray-100 dark:border-gray-700'}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{habit.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 capitalize mt-1">{habit.frequency} • Streak: {habit.streak} {streakUnit}</p>
                  </div>
                  <button onClick={() => handleDelete(habit._id)} className="text-gray-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
                
                {habit.targetAmount > 0 && (
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Target: {formatCurrency(habit.targetAmount, currency)}</p>
                )}

                <button 
  onClick={() => handleToggle(habit._id)}
                  disabled={completed && !completedToday}
  className={`w-full py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium transition-all ${
    completed 
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 disabled:cursor-default disabled:hover:bg-green-100 dark:disabled:hover:bg-green-900/30'
      : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 border border-gray-200 dark:border-gray-600'
  }`}
>
  {completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  {completed ? completionLabel : 'Mark Complete'}
</button>
              </div>
            );
          })
        )}
      </div>

      {/* Consistency Heatmap */}
      {habits.length > 0 && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Consistency Heatmap (Last 365 Days)</h2>
          <HabitHeatmap completions={habits.flatMap(h => h.completionDates || [])} />
          <p className="text-xs text-gray-400 mt-3">Green squares indicate days you completed at least one habit.</p>
        </div>
      )}
    </div>
  );
}