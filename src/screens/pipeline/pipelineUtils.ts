import type { BoardFilters, Deal, Stage } from './pipelineTypes';

export const BRAND_GREEN = '#237A3E';
export const DEFAULT_STAGE_COLOR = '#8B8D98';

// Same reasons the web asks for when a deal is closed (Crm::Deal::WIN_REASONS / LOSS_REASONS).
export const WIN_REASONS = [
  'not_informed',
  'best_price',
  'delivery_time',
  'relationship',
  'referral',
  'product_features',
  'other',
];
export const LOSS_REASONS = [
  'price',
  'no_interest',
  'competitor',
  'no_response',
  'out_of_profile',
  'other',
];

export const DEFAULT_FILTERS: BoardFilters = {
  search: '',
  status: 'all',
  assigneeId: 0,
  stageId: 0,
  dateField: 'created_at',
  from: null,
  to: null,
};

const wholeCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});
const centsCurrency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatCurrency = (value: number) =>
  Number.isInteger(value || 0) ? wholeCurrency.format(value || 0) : centsCurrency.format(value);

const pad = (value: number) => String(value).padStart(2, '0');

export const toDateValue = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDateValue = (value: string | null) => {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};

export const formatDate = (value: string | null) =>
  parseDateValue(value)?.toLocaleDateString('pt-BR') ?? '';

export const formatSeconds = (seconds: number) =>
  new Date(seconds * 1000).toLocaleDateString('pt-BR');

export const isClosingStage = (stage: Stage | undefined) =>
  stage?.stage_type === 'won' || stage?.stage_type === 'lost';

const normalize = (value: string | null | undefined) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const dealSeconds = (deal: Deal, field: BoardFilters['dateField']) => {
  if (field === 'expected_close_date') {
    const date = parseDateValue(deal.expected_close_date);
    return date ? date.getTime() / 1000 : null;
  }
  return deal[field];
};

const matchesSearch = (deal: Deal, search: string) => {
  const term = normalize(search.trim());
  if (!term) return true;
  const haystack = normalize(
    [
      deal.display_name,
      deal.contact?.name,
      deal.contact?.phone_number,
      deal.company?.name,
      `#${deal.number}`,
    ].join(' '),
  );
  const digits = term.replace(/\D/g, '');
  return (
    haystack.includes(term) || (digits.length >= 3 && haystack.replace(/\D/g, '').includes(digits))
  );
};

const matchesPeriod = (deal: Deal, filters: BoardFilters) => {
  if (!filters.from && !filters.to) return true;
  const seconds = dealSeconds(deal, filters.dateField);
  if (seconds == null) return false;
  const start = parseDateValue(filters.from);
  const end = parseDateValue(filters.to);
  if (end) end.setHours(23, 59, 59);
  return (!start || seconds >= start.getTime() / 1000) && (!end || seconds <= end.getTime() / 1000);
};

export const applyBoardFilters = (deals: Deal[], filters: BoardFilters) =>
  deals.filter(
    deal =>
      matchesSearch(deal, filters.search) &&
      (filters.status === 'all' || deal.status === filters.status) &&
      (!filters.assigneeId || deal.assignee.id === filters.assigneeId) &&
      (!filters.stageId || deal.stage_id === filters.stageId) &&
      matchesPeriod(deal, filters),
  );

export const countActiveFilters = (filters: BoardFilters) =>
  [
    filters.status !== 'all',
    !!filters.assigneeId,
    !!filters.stageId,
    !!(filters.from || filters.to),
  ].filter(Boolean).length;

export const parseMoney = (text: string) => {
  const normalized = text
    .replace(/[^\d,.]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const value = Number(normalized);
  return Number.isFinite(value) ? value : 0;
};

export const moneyText = (value: number) => (value ? value.toFixed(2).replace('.', ',') : '');
