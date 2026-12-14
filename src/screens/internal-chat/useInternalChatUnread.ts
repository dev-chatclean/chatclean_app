import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { INTERNAL_CHAT_MESSAGE, onChatcleanEvent } from '@/utils/chatcleanEvents';

import { fetchInternalChats } from './internalChatService';

// ChatClean (CCV2-122): unread internal chat messages for badges; null while the server has no chat.
export const useInternalChatUnread = () => {
  const [unread, setUnread] = useState<number | null>(null);

  const load = useCallback(() => {
    fetchInternalChats()
      .then(({ meta }) => setUnread(meta.unread_count))
      .catch(() => setUnread(null));
  }, []);

  useFocusEffect(load);

  useEffect(() => {
    const subscription = onChatcleanEvent(INTERNAL_CHAT_MESSAGE, load);
    return () => subscription.remove();
  }, [load]);

  return unread;
};
