const periodStart = (value, frequency) => {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);

  if (frequency === 'weekly') {
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  } else if (frequency === 'monthly') {
    date.setUTCDate(1);
  }

  return date;
};

const samePeriod = (first, second, frequency) =>
  periodStart(first, frequency).getTime() === periodStart(second, frequency).getTime();

const previousPeriod = (date, frequency) => {
  const previous = new Date(date);
  if (frequency === 'daily') previous.setUTCDate(previous.getUTCDate() - 1);
  if (frequency === 'weekly') previous.setUTCDate(previous.getUTCDate() - 7);
  if (frequency === 'monthly') previous.setUTCMonth(previous.getUTCMonth() - 1);
  return previous;
};

const calculateStreak = (completionDates, frequency) => {
  const completedPeriods = new Set(
    completionDates.map(date => periodStart(date, frequency).getTime())
  );
  let current = [...completedPeriods].sort((a, b) => b - a)[0];
  let streak = 0;

  while (current !== undefined && completedPeriods.has(current)) {
    streak += 1;
    current = previousPeriod(new Date(current), frequency).getTime();
  }

  return streak;
};

module.exports = { calculateStreak, periodStart, samePeriod };
