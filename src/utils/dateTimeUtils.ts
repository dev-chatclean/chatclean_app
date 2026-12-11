import { fromUnixTime, formatDistanceToNow, isSameDay, format, differenceInDays } from 'date-fns';
import i18n from '@/i18n';
import { UnixTimestamp } from '@/types';

export const formatRelativeTime = (time: number) => {
  const unixTime = fromUnixTime(time);
  return formatDistanceToNow(unixTime, { addSuffix: true });
};

// ChatClean (CCV2-71): short relative time ("5m ago", "há 5min") from the translation files,
// and 24h time and dd/MM/yyyy dates in Portuguese.
const isPortuguese = () => i18n.locale?.startsWith('pt');

export const formatTimeToShortForm = (time: string, withAgo = false) => {
  if (time === 'less than a minute ago') return i18n.t('CHATCLEAN.TIME.NOW');

  const match = time
    .replace(/about|over|almost/g, '')
    .trim()
    .match(/^(a|an|\d+) (minute|hour|day|month|year)s? ago$/);
  if (!match) return time;

  const count = Number.isNaN(Number(match[1])) ? 1 : Number(match[1]);
  const unit = i18n.t(`CHATCLEAN.TIME.UNITS.${match[2].toUpperCase()}`, { count });
  const shortTime = `${count}${unit}`;
  return withAgo ? i18n.t('CHATCLEAN.TIME.AGO', { time: shortTime }) : shortTime;
};

export const formatDate = (date: UnixTimestamp, dateFormat?: string) => {
  const dateObj = fromUnixTime(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (isSameDay(dateObj, today)) {
    return i18n.t('CONVERSATION.TODAY');
  }
  if (isSameDay(dateObj, yesterday)) {
    return i18n.t('CONVERSATION.YESTERDAY');
  }
  return format(dateObj, dateFormat ?? (isPortuguese() ? 'dd/MM/yyyy' : 'MMM dd, yyyy'));
};

export const unixTimestampToReadableTime = (unixTimestamp: number) => {
  const date = new Date(unixTimestamp * 1000); // Convert Unix timestamp to milliseconds
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  if (isPortuguese()) return `${hours.toString().padStart(2, '0')}:${minutes}`;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = (hours % 12 || 12).toString().padStart(2, '0');

  return `${formattedHours}:${minutes} ${ampm}`;
};

export const getDayDifferenceFromNow = (now: Date, timestampInSeconds: UnixTimestamp) => {
  return differenceInDays(now, fromUnixTime(timestampInSeconds));
};

export const hasOneDayPassed = (timestamp: UnixTimestamp) => {
  if (!timestamp) return true;
  return getDayDifferenceFromNow(new Date(), timestamp) >= 1;
};

export const messageStamp = ({
  time,
  dateFormat = 'h:mm a',
}: {
  time: number;
  dateFormat?: string;
}) => {
  const unixTime = fromUnixTime(time);
  return format(unixTime, dateFormat);
};
