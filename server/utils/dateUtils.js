export const normalizeUtcDay = (input) => {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
};

export const calculateRentalDays = (startDate, endDate) => {
  const start = normalizeUtcDay(startDate);
  const end = normalizeUtcDay(endDate);
  if (!start || !end) return 0;
  const diffMs = end.getTime() - start.getTime();
  // Inclusive rental days (e.g., May 1 to May 1 = 1 day, May 1 to May 3 = 3 days)
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
};

export const datesOverlap = (aStart, aEnd, bStart, bEnd) => {
  return new Date(aStart) <= new Date(bEnd) && new Date(aEnd) >= new Date(bStart);
};

export const generateCode = (prefix = 'RL') => {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  const ts = Date.now().toString(36).slice(-3).toUpperCase();
  return `${prefix}-${ts}${random}`;
};
