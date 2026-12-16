import { apiService } from '@/services/APIService';
import type { AccountScopedRequestConfig } from '@/services/APIService';
import { ConversationService } from '@/store/conversation/conversationService';
import type { ConversationListMeta } from '@/types';
import type { Deal, Pipeline, Stage } from '@/screens/pipeline/pipelineTypes';

// ChatClean (CCV2-117): data of the home tab in the Figma layout — the service summary of the
// chosen period, the queue, the default pipeline and the latest deals.

export type HomePeriod = 'today' | '7d' | '30d';

export interface ServiceSummary {
  conversations: number;
  previousConversations: number;
  avgFirstResponseSeconds: number;
  series: number[];
}

export interface PipelineSnapshot {
  stages: { stage: Stage; count: number }[];
  openValue: number;
  openCount: number;
  recentDeals: Deal[];
}

export const RECENT_DEALS_COUNT = 3;
const MAX_STAGE_BARS = 5;
const DAY_SECONDS = 86400;
const PERIOD_DAYS: Record<Exclude<HomePeriod, 'today'>, number> = { '7d': 7, '30d': 30 };

// Accounts without the CRM answer 403/404; agents without report access answer 401/403.
const CRM_CONFIG: AccountScopedRequestConfig = { quietStatuses: [403, 404] };
const REPORT_CONFIG: AccountScopedRequestConfig = { apiVersion: 'v2', quietStatuses: [401, 403] };

const periodRange = (period: HomePeriod) => {
  const now = Math.floor(Date.now() / 1000);
  if (period === 'today') {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    return { since: Math.floor(midnight.getTime() / 1000), until: now, groupBy: 'hour' };
  }
  return { since: now - PERIOD_DAYS[period] * DAY_SECONDS, until: now, groupBy: 'day' };
};

// Returns null when the user cannot see reports; the card then shows the open conversations.
export const fetchServiceSummary = async (period: HomePeriod): Promise<ServiceSummary | null> => {
  const { since, until, groupBy } = periodRange(period);
  const timezoneOffset = -new Date().getTimezoneOffset() / 60;
  const common = { type: 'account', since, until, timezone_offset: timezoneOffset };
  try {
    const [summary, series] = await Promise.all([
      apiService.get<{
        conversations_count: number;
        avg_first_response_time: number;
        previous: { conversations_count: number };
      }>('reports/summary', { ...REPORT_CONFIG, params: common }),
      apiService.get<{ value: number; timestamp: number }[]>('reports', {
        ...REPORT_CONFIG,
        params: { ...common, metric: 'conversations_count', group_by: groupBy },
      }),
    ]);
    return {
      conversations: summary.data.conversations_count,
      previousConversations: summary.data.previous.conversations_count,
      avgFirstResponseSeconds: Number(summary.data.avg_first_response_time) || 0,
      series: series.data.map(point => Number(point.value) || 0),
    };
  } catch {
    return null;
  }
};

export const fetchConversationMeta = async (): Promise<ConversationListMeta> => {
  const { meta } = await ConversationService.getConversations({
    status: 'open',
    assigneeType: 'me',
    page: 1,
    sortBy: 'latest',
  });
  return meta;
};

// Returns null for accounts without the CRM; the home then hides the pipeline blocks.
export const fetchPipelineSnapshot = async (): Promise<PipelineSnapshot | null> => {
  try {
    const { data } = await apiService.get<{ payload: Pipeline[] }>('crm/pipelines', CRM_CONFIG);
    const pipeline = data.payload.find(item => item.is_default) ?? data.payload[0];
    if (!pipeline) return { stages: [], openValue: 0, openCount: 0, recentDeals: [] };
    const deals = await apiService.get<{ payload: Deal[] }>('crm/deals', {
      ...CRM_CONFIG,
      params: { pipeline_id: pipeline.id },
    });
    const open = deals.data.payload.filter(deal => deal.status === 'open');
    const stages = [...pipeline.stages]
      .filter(stage => stage.stage_type === 'initial' || stage.stage_type === 'regular')
      .sort((a, b) => a.position - b.position)
      .slice(0, MAX_STAGE_BARS)
      .map(stage => ({ stage, count: open.filter(deal => deal.stage_id === stage.id).length }));
    return {
      stages,
      openValue: open.reduce((sum, deal) => sum + Number(deal.value || 0), 0),
      openCount: open.length,
      recentDeals: [...deals.data.payload]
        .sort((a, b) => b.created_at - a.created_at)
        .slice(0, RECENT_DEALS_COUNT),
    };
  } catch {
    return null;
  }
};

export const fetchContactCount = async () => {
  const { data } = await apiService.get<{ meta: { count: number } }>('contacts', {
    params: { page: 1 },
  });
  return data.meta.count;
};

export const fetchUnreadNotificationCount = async () => {
  const { data } = await apiService.get<number>('notifications/unread_count');
  return data;
};
