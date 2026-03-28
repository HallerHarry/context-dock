export const CATEGORIES = {
  work:   { label: 'Work',   color: '#185FA5', border: '#185FA5' },
  geist:  { label: 'Geist',  color: '#534AB7', border: '#534AB7' },
  life:   { label: 'Life',   color: '#D85A30', border: '#D85A30' },
  health: { label: 'Health', color: '#0F6E56', border: '#0F6E56' },
};

export function staleness(dateStr) {
  if (!dateStr) return { color: '#E24B4A', label: 'No notes' };
  const days = Math.floor((Date.now() - new Date(dateStr.replace(' ', 'T') + 'Z').getTime()) / 86400000);
  if (days <= 3) return { color: '#5DCAA5', label: `${days}d ago`, days };
  if (days <= 7) return { color: '#EF9F27', label: `${days}d ago`, days };
  return { color: '#E24B4A', label: `${days}d ago`, days };
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr.replace(' ', 'T') + 'Z');
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
}
