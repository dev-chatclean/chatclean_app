import { Platform } from 'react-native';
import { NOTIFICATION_TYPES } from '@/constants';
import { Notification } from '@/types/Notification';

let notifee: typeof import('@notifee/react-native').default | undefined;

if (Platform.OS === 'ios') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  notifee = require('@notifee/react-native')
    .default as typeof import('@notifee/react-native').default;
}

export const clearAllDeliveredNotifications = async () => {
  if (Platform.OS === 'ios' && notifee) {
    await notifee.cancelAllNotifications();
  }
};

export const updateBadgeCount = async ({ count = 0 }) => {
  if (Platform.OS === 'ios' && count >= 0 && notifee) {
    await notifee.setBadgeCount(count);
  }
};

export const findConversationLinkFromPush = ({
  notification,
  installationUrl,
  currentAccountId,
}: {
  notification: Notification;
  installationUrl: string;
  currentAccountId?: number;
}) => {
  const { notificationType } = notification;

  if (NOTIFICATION_TYPES.includes(notificationType)) {
    const { primaryActor, primaryActorId, primaryActorType } = notification;
    let conversationId = null;
    if (primaryActorType === 'Conversation') {
      conversationId = primaryActor.id;
    } else if (primaryActorType === 'Message') {
      conversationId = primaryActor.conversationId;
    }
    if (conversationId) {
      // Older servers omit accountId; fall back to the active account so the link stays valid.
      const accountId = notification.accountId ?? currentAccountId;
      const conversationLink = `${installationUrl}/app/accounts/${accountId}/conversations/${conversationId}/${primaryActorId}/${primaryActorType}`;
      return conversationLink;
    }
  }
  return;
};

interface FCMMessage {
  data?: {
    payload?: string;
    notification?: string;
  };
}

// A push can arrive without the field the branch below reads, and its contents
// come from the server, so a parse is never assumed to succeed.
const parseJSON = (value?: string) => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

export const findNotificationFromFCM = ({ message }: { message: FCMMessage }) => {
  // FCM HTTP v1
  if (message?.data?.payload) {
    return parseJSON(message.data.payload)?.data?.notification ?? null;
  }
  // FCM legacy. It will be deprecated soon
  return parseJSON(message?.data?.notification);
};

// ChatClean (CCV2-70): task reminders and internal chat messages carry data.chatclean instead of a
// notification. The tap becomes a chatclean/... link that getStateFromPath turns into the screen.
interface ChatCleanPush {
  type?: string;
  account_id?: number;
  internal_chat_id?: number;
  chat_title?: string;
  group?: boolean;
}

export const findChatCleanLinkFromFCM = ({
  message,
  installationUrl,
}: {
  message: FCMMessage;
  installationUrl: string;
}) => {
  const push: ChatCleanPush | null = parseJSON(message?.data?.payload)?.data?.chatclean ?? null;
  if (!push?.account_id) {
    return;
  }
  const accountLink = `${installationUrl}/chatclean/accounts/${push.account_id}`;
  if (push.type === 'message_report') {
    return `${accountLink}/message_reports`;
  }
  if (push.type === 'task_reminder') {
    return `${accountLink}/tasks`;
  }
  if (push.type === 'internal_chat_message' && push.internal_chat_id) {
    const title = push.chat_title ? `title=${encodeURIComponent(push.chat_title)}&` : '';
    return `${accountLink}/internal_chats/${push.internal_chat_id}?${title}group=${push.group ? 1 : 0}`;
  }
  return;
};

export type ChatCleanLinkRoute =
  | { name: 'Tasks' }
  | { name: 'MessageReports' }
  | {
      name: 'InternalChatRoom';
      params: { chatId: number; title: string | null; isGroup: boolean };
    };

const CHATCLEAN_PATH =
  /^\/?chatclean\/accounts\/(\d+)\/(?:tasks|(message_reports)|internal_chats\/(\d+))(?:\?(.*))?$/;

export const parseChatCleanPath = (
  path: string,
): { accountId: number; route: ChatCleanLinkRoute } | null => {
  const match = CHATCLEAN_PATH.exec(path);
  if (!match) {
    return null;
  }
  const [, accountId, reports, chatId, queryString = ''] = match;
  if (reports) {
    return { accountId: Number(accountId), route: { name: 'MessageReports' } };
  }
  if (!chatId) {
    return { accountId: Number(accountId), route: { name: 'Tasks' } };
  }
  const query = new Map(
    queryString.split('&').map(pair => {
      const [key, value = ''] = pair.split('=');
      return [key, decodeURIComponent(value)] as const;
    }),
  );
  return {
    accountId: Number(accountId),
    route: {
      name: 'InternalChatRoom',
      params: {
        chatId: Number(chatId),
        title: query.get('title') || null,
        isGroup: query.get('group') === '1',
      },
    },
  };
};
