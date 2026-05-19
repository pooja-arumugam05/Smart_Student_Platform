import { formatDistanceToNow, format, isToday, isYesterday, parseISO } from 'date-fns';

export function formatRelativeTime(dateStr) {
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return '';
  }
}

export function formatDate(dateStr, fmt = 'MMM d, yyyy') {
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    return format(date, fmt);
  } catch {
    return '';
  }
}

export function groupByDate(items, dateField = 'created_at') {
  const groups = { Today: [], Yesterday: [], 'Last 7 Days': [], Older: [] };
  const now = new Date();
  items.forEach(item => {
    const date = parseISO(item[dateField]);
    if (isToday(date)) groups['Today'].push(item);
    else if (isYesterday(date)) groups['Yesterday'].push(item);
    else if ((now - date) / (1000 * 60 * 60 * 24) <= 7) groups['Last 7 Days'].push(item);
    else groups['Older'].push(item);
  });
  return groups;
}

export function getDaysRemaining(dateStr) {
  try {
    const date = parseISO(dateStr);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    return Math.ceil((date - now) / (1000 * 60 * 60 * 24));
  } catch {
    return null;
  }
}

export function getExamBadgeColor(daysRemaining) {
  if (daysRemaining <= 3) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  if (daysRemaining <= 7) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
  return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
}

export function getScoreColor(score, total) {
  const pct = (score / total) * 100;
  if (pct >= 80) return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  if (pct >= 50) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
  return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
}

export function getScoreColorLine(score, total) {
  const pct = (score / total) * 100;
  if (pct >= 80) return '#22c55e';
  if (pct >= 50) return '#f59e0b';
  return '#ef4444';
}

export function truncate(str, n = 40) {
  if (!str) return '';
  return str.length > n ? str.slice(0, n) + '…' : str;
}

export function resumeCompletion(data) {
  if (!data) return 0;
  const fields = ['education', 'skills', 'projects', 'experience', 'summary'];
  const filled = fields.filter(f => data[f] && String(data[f]).trim() !== '').length;
  return Math.round((filled / fields.length) * 100);
}

export function getMoodTip(score) {
  const tips = {
    5: "Amazing! Keep up your great energy. Try teaching a friend what you learned today!",
    4: "Great mood! Perfect time to tackle that difficult topic you've been avoiding.",
    3: "Neutral day? Take a 5-minute break, drink water, and try again.",
    2: "Feeling low? That's okay. Try box breathing: inhale 4s, hold 4s, exhale 4s.",
    1: "It's okay to not be okay. Please talk to someone you trust or your school counselor.",
  };
  return tips[score] || '';
}

export function getMoodEmoji(score) {
  const emojis = { 1: '😢', 2: '😔', 3: '😐', 4: '😊', 5: '😄' };
  return emojis[score] || '😐';
}

export function getAssignmentColor(dueDate, status) {
  if (status === 'done') return 'border-green-400';
  const days = getDaysRemaining(dueDate);
  if (days < 0) return 'border-red-400';
  if (days <= 2) return 'border-yellow-400';
  return 'border-green-400';
}

export function getAssignmentBadge(dueDate, status) {
  if (status === 'done') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  const days = getDaysRemaining(dueDate);
  if (days < 0) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  if (days <= 2) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
  return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
}

export function getDayName() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

export function getToday() {
  return new Date().toISOString().split('T')[0];
}

export function generateSessionName(firstMessage) {
  return truncate(firstMessage, 30) || 'New Chat';
}

export function categoryColor(cat) {
  const map = {
    Academic: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    Administrative: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    Wellbeing: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    Career: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    Technical: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  };
  return map[cat] || map['Technical'];
}

export function priorityColor(p) {
  const map = {
    Low: 'bg-gray-100 text-gray-600',
    Medium: 'bg-blue-100 text-blue-700',
    High: 'bg-orange-100 text-orange-700',
    Urgent: 'bg-red-100 text-red-700',
  };
  return map[p] || map['Low'];
}

export function statusColor(s) {
  const map = {
    submitted: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
    under_review: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    responded: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  };
  return map[s] || map['submitted'];
}
