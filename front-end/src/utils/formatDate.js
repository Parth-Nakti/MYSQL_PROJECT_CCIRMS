import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';

/**
 * Parse a date string safely.
 * @param {string|Date} date
 * @returns {Date|null}
 */
const parseDate = (date) => {
  if (!date) return null;
  const d = typeof date === 'string' ? parseISO(date) : date;
  return isValid(d) ? d : null;
};

/**
 * Format a date as "Jan 15, 2024"
 */
export const formatDate = (date) => {
  const d = parseDate(date);
  return d ? format(d, 'MMM dd, yyyy') : '—';
};

/**
 * Format a date with time as "Jan 15, 2024 at 10:30 AM"
 */
export const formatDateTime = (date) => {
  const d = parseDate(date);
  return d ? format(d, "MMM dd, yyyy 'at' hh:mm a") : '—';
};

/**
 * Format as relative time: "3 days ago", "in 2 hours"
 */
export const formatRelative = (date) => {
  const d = parseDate(date);
  return d ? formatDistanceToNow(d, { addSuffix: true }) : '—';
};

/**
 * Format for HTML date input: "2024-01-15"
 */
export const formatInputDate = (date) => {
  const d = parseDate(date);
  return d ? format(d, 'yyyy-MM-dd') : '';
};

/**
 * Format for display in tables: "15/01/2024"
 */
export const formatShortDate = (date) => {
  const d = parseDate(date);
  return d ? format(d, 'dd/MM/yyyy') : '—';
};

/**
 * Format hearing date with day of week: "Monday, January 15, 2024"
 */
export const formatHearingDate = (date) => {
  const d = parseDate(date);
  return d ? format(d, 'EEEE, MMMM dd, yyyy') : '—';
};

/**
 * Get year only
 */
export const formatYear = (date) => {
  const d = parseDate(date);
  return d ? format(d, 'yyyy') : '—';
};
