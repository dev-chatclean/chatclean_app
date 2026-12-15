import { apiService } from '@/services/APIService';
import type { AccountScopedRequestConfig } from '@/services/APIService';
import { ConversationService } from '@/store/conversation/conversationService';
import type { Conversation, ConversationListMeta } from '@/types';

export interface HomeDeal {
  id: number;
  title: string;
  display_name: string;
  value: number;
  status: 'open' | 'won' | 'lost';
  stage_name: string;
  stage_color: string;
  created_at: number;
  contact: { id: number; name: string | null } | null;
}

interface Pipeline {
  id: number;
  is_default: boolean;
}

export const RECENT_DEALS_COUNT = 4;
export const RECENT_CONVERSATIONS_COUNT = 5;

// Accounts without the CRM answer 403/404 here; the home then simply hides its deals block.
const CRM_CONFIG: AccountScopedRequestConfig = { quietStatuses: [403, 404] };

export const fetchRecentDeals = async (): Promise<HomeDeal[] | null> => {
  try {
    const { data } = await apiService.get<{ payload: Pipeline[] }>('crm/pipelines', CRM_CONFIG);
    const pipeline = data.payload.find(item => item.is_default) ?? data.payload[0];
    if (!pipeline) return [];
    const deals = await apiService.get<{ payload: HomeDeal[] }>('crm/deals', {
      ...CRM_CONFIG,
      params: { pipeline_id: pipeline.id },
    });
    return [...deals.data.payload]
      .sort((a, b) => b.created_at - a.created_at)
      .slice(0, RECENT_DEALS_COUNT);
  } catch {
    return null;
  }
};

export const fetchMyOpenConversations = async (): Promise<{
  conversations: Conversation[];
  meta: ConversationListMeta;
}> => {
  const { conversations, meta } = await ConversationService.getConversations({
    status: 'open',
    assigneeType: 'me',
    page: 1,
    sortBy: 'latest',
  });
  return { conversations: conversations.slice(0, RECENT_CONVERSATIONS_COUNT), meta };
};

export const fetchUnreadNotificationCount = async () => {
  const { data } = await apiService.get<number>('notifications/unread_count');
  return data;
};
