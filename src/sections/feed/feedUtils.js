import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

import { formatDate } from '../../utils/formatTime';

dayjs.extend(utc);

// ----------------------------------------------------------------------

export const FEED_MODES = ['SOCIAL', 'PROFESSIONAL'];

export const FEED_SORTS = ['FOR_YOU', 'CREATED_DESC'];

export const REACTIONS = [
  { type: 'LIKE', emoji: '👍' },
  { type: 'LOVE', emoji: '❤️' },
  { type: 'SUPPORT', emoji: '🤝' },
  { type: 'FUNNY', emoji: '😂' },
  { type: 'SURPRISE', emoji: '😮' },
  { type: 'SYMPATHIZE', emoji: '😢' },
];

export const reactionEmoji = (type) => REACTIONS.find((r) => r.type === type)?.emoji ?? null;

/** Compact age like "now", "5m", "3h", "2d"; older posts show the date. API times are UTC. */
export function shortTimeAgo(date) {
  if (!date) return '';
  const then = dayjs.utc(date);
  if (!then.isValid()) return '';

  const minutes = Math.max(0, dayjs.utc().diff(then, 'minute'));
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return formatDate(date);
}

export function compactCount(value) {
  const n = Number(value) || 0;
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}
