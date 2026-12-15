import { apiService } from '@/services/APIService';
import type { AccountScopedRequestConfig } from '@/services/APIService';

// ChatClean (CCV2-122): internal chat API (api/v1/accounts/:id/internal_chats).

export interface ChatUser {
  id: number;
  name: string;
  thumbnail: string | null;
}

export interface InternalChat {
  id: number;
  chat_type: 'direct' | 'group';
  name: string | null;
  thumbnail: string | null;
  last_message_at: number | null;
  unread_count: number;
  members: ChatUser[];
  last_message: { content: string; sender_id: number; created_at: number } | null;
}

export interface InternalChatMessage {
  id: number;
  internal_chat_id: number;
  account_id: number;
  content: string;
  created_at: number;
  sender: ChatUser;
}

// Servers without the internal chat answer 404; the screens then show their "not available" state.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [404] };

export const fetchInternalChats = async () => {
  const { data } = await apiService.get<{
    payload: InternalChat[];
    meta: { unread_count: number };
  }>('internal_chats', QUIET);
  return data;
};

export const createInternalChat = async (params: {
  chatType: 'direct' | 'group';
  userIds: number[];
  name?: string;
}) => {
  const { data } = await apiService.post<InternalChat>('internal_chats', {
    internal_chat: { chat_type: params.chatType, user_ids: params.userIds, name: params.name },
  });
  return data;
};

export const markInternalChatRead = async (chatId: number) => {
  const { data } = await apiService.post<InternalChat>(`internal_chats/${chatId}/read`, {}, QUIET);
  return data;
};

export const fetchInternalChatMessages = async (chatId: number, before?: number) => {
  const { data } = await apiService.get<{ payload: InternalChatMessage[] }>(
    `internal_chats/${chatId}/messages`,
    { params: before ? { before } : {} },
  );
  return data.payload;
};

export const sendInternalChatMessage = async (chatId: number, content: string) => {
  const { data } = await apiService.post<InternalChatMessage>(`internal_chats/${chatId}/messages`, {
    message: { content },
  });
  return data;
};

export const fetchAccountUsers = async (): Promise<ChatUser[]> => {
  const { data } =
    await apiService.get<
      { id: number; available_name?: string; name: string; thumbnail?: string }[]
    >('agents');
  return data.map(user => ({
    id: user.id,
    name: user.available_name || user.name,
    thumbnail: user.thumbnail ?? null,
  }));
};
