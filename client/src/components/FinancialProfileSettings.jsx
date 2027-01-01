import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatCurrency';

const defaultProfile = {
  monthlyBudget: 0,
  currency: 'USD',
  riskTolerance: 'medium',
};

export default function FinancialProfileSettings() {
  const { updateFinancialProfile } = useAuth();
  const [profile, setProfile] = useState(defaultProfile);
  const [incomeSources, setIncomeSources] = useState([]);
  const [sourceDraft, setSourceDraft] = useState({
    source: '',
    amount: '',
    frequency: 'monthly',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data } = await api.get('/profile');
        const financialProfile = data.financialProfile || defaultProfile;
        setProfile(financialProfile);
        updateFinancialProfile(financialProfile);
        setIncomeSources(data.incomeSources || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load your financial profile.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [updateFinancialProfile]);

  const addIncomeSource = () => {
    const amount = Number(sourceDraft.amount);
    if (!sourceDraft.source.trim() || !Number.isFinite(amount) || amount <= 0) {
      setError('Enter an income source and a positive amount.');
      return;
    }

    setError('');
    setSaved(false);
    setIncomeSources((sources) => [
      ...sources,
      { ...sourceDraft, source: sourceDraft.source.trim(), amount },
    ]);
    setSourceDraft({ source: '', amount: '', frequency: 'monthly' });
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const { data } = await api.put('/profile', {
        financialProfile: {
          ...profile,
          monthlyBudget: Number(profile.monthlyBudget),
        },
        incomeSources,
      });
      setProfile(data.financialProfile);
      updateFinancialProfile(data.financialProfile);
      setIncomeSources(data.incomeSources);
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save your financial profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="rounded-xl bg-white p-6 text-gray-500 dark:bg-gray-800 dark:text-gray-400">Loading financial profile...</div>;
  }

  return (
    <section className="mb-8 rounded-xl border border-gray-300 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Financial Profile</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Set your planning preferences and record your regular income sources. Currency changes update labels only; they do not convert existing amounts.
        </p>
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">{error}</p>}
      {saved && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-300">Profile saved.</p>}

      <form onSubmit={saveProfile} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Monthly budget
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={profile.monthlyBudget}
              onChange={(event) => setProfile({ ...profile, monthlyBudget: event.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </label>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Currency code
            <input
              type="text"
              minLength={3}
              maxLength={3}
              pattern="[A-Z]{3}"
              required
              value={profile.currency}
              onChange={(event) => setProfile({ ...profile, currency: event.target.value.toUpperCase() })}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </label>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Risk tolerance
            <select
              value={profile.riskTolerance}
              onChange={(event) => setProfile({ ...profile, riskTolerance: event.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>

        <div>
          <h3 className="mb-3 font-medium text-gray-900 dark:text-white">Income sources</h3>
          {incomeSources.length === 0 ? (
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">No regular income sources added yet.</p>
          ) : (
            <ul className="mb-4 space-y-2">
              {incomeSources.map((source, index) => (
                <li key={`${source.source}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-700/50">
                  <span className="text-gray-800 dark:text-gray-200">{source.source} · {source.frequency}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatCurrency(source.amount, profile.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIncomeSources((sources) => sources.filter((_, sourceIndex) => sourceIndex !== index));
                        setSaved(false);
                      }}
                      className="text-sm text-red-600 hover:text-red-700 dark:text-red-400"
                      aria-label={`Remove ${source.source}`}
                    >
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem_10rem_auto]">
            <input
              type="text"
              maxLength={100}
              placeholder="Source (e.g. Salary)"
              value={sourceDraft.source}
              onChange={(event) => setSourceDraft({ ...sourceDraft, source: event.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Amount"
              value={sourceDraft.amount}
              onChange={(event) => setSourceDraft({ ...sourceDraft, amount: event.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <select
              value={sourceDraft.frequency}
              onChange={(event) => setSourceDraft({ ...sourceDraft, frequency: event.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              <option value="weekly">Weekly</option>
              <option value="bi-weekly">Bi-weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <button type="button" onClick={addIncomeSource} className="rounded-lg border border-blue-200 px-4 py-2 font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-900/20">
              Add source
            </button>
          </div>
        </div>

        <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? 'Saving...' : 'Save financial profile'}
        </button>
      </form>
    </section>
  );
}
