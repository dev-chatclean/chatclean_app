import { Alert } from 'react-native';

import i18n from '@/i18n';
import { apiService } from '@/services/APIService';
import { showToast } from '@/utils/toastUtils';

type Reason = 'abuse' | 'spam';
type Source = { conversationId: number } | { chatId: number };

export interface MessageReport {
  id: number;
  reason: Reason;
  created_at: number;
  internal: boolean;
  sender_name?: string;
  content?: string;
  sent_at?: number;
  conversation_id?: number;
  contact_id?: number;
  attachments?: string[];
}

export const confirmReport = (source: Source, messageId: number) => {
  const parent =
    'chatId' in source
      ? `internal_chats/${source.chatId}`
      : `conversations/${source.conversationId}`;

  const submit = async (reason: Reason) => {
    try {
      await apiService.post(`${parent}/messages/${messageId}/report`, { reason });
      showToast({ message: i18n.t('CHATCLEAN.MODERATION.SENT') });
    } catch {
      // APIService displays the request error.
    }
  };

  Alert.alert(i18n.t('CHATCLEAN.MODERATION.REPORT'), i18n.t('CHATCLEAN.MODERATION.CONFIRM'), [
    { text: i18n.t('CHATCLEAN.MODERATION.ABUSE'), onPress: () => submit('abuse') },
    { text: i18n.t('CHATCLEAN.MODERATION.SPAM'), onPress: () => submit('spam') },
    { text: i18n.t('CHATCLEAN.PROFILE.CANCEL'), style: 'cancel' },
  ]);
};

export const fetchReports = async (after?: number) => {
  const { data } = await apiService.get<{ payload: MessageReport[]; next_cursor: number | null }>(
    'message_reports',
    { params: { after } },
  );
  return data;
};

export const reviewReport = (id: number) => apiService.post(`message_reports/${id}/review`);
