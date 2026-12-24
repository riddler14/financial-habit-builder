import { useMemo } from 'react';

const getLast365Days = () => {
  const dates = [];
  const today = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
};

export default function HabitHeatmap({ completions }) {
  const dates = useMemo(() => getLast365Days(), []);
  
  // FIX: Normalize ALL completion dates to YYYY-MM-DD strings
  const completionSet = useMemo(() => {
    if (!completions || !Array.isArray(completions)) return new Set();
    return new Set(
      completions.map(date => 
        typeof date === 'string' 
          ? date.split('T')[0] 
          : new Date(date).toISOString().split('T')[0]
      )
    );
  }, [completions]);

  const getIntensity = (dateStr) => completionSet.has(dateStr) ? 1 : 0;

  const getColor = (level) => {
  if (level === 0) return 'bg-gray-200 dark:bg-gray-700'; // Empty state
  if (level === 1) return 'bg-green-500 dark:bg-green-600'; // Completed
  return 'bg-green-700 dark:bg-green-400'; // High intensity
};

  const weeks = [];
  let currentWeek = [];
  dates.forEach((date, idx) => {
    currentWeek.push({ date, level: getIntensity(date) });
    if (currentWeek.length === 7 || idx === dates.length - 1) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex gap-[3px] min-w-max">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-[3px]">
            {week.map((day) => (
              <div
                key={day.date}
                className={`w-3 h-3 rounded-sm ${getColor(day.level)} transition-colors`}
                title={`${day.date}: ${day.level ? 'Completed' : 'Missed'}`}
              />
            ))}
          </div>
        ))}
      </div>
      
      <div className="flex items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
        <span>Less</span>
        <div className="flex gap-[3px]">
  <div className="w-3 h-3 rounded-sm bg-gray-200 dark:bg-gray-700"></div>
  <div className="w-3 h-3 rounded-sm bg-green-500 dark:bg-green-600"></div>
  <div className="w-3 h-3 rounded-sm bg-green-700 dark:bg-green-400"></div>
</div>
        <span>More</span>
      </div>
    </div>
  );
}