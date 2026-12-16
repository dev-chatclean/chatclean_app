import React from 'react';
import { Text, View } from 'react-native';

import { BrandIcon, type BrandIconName } from '@/components-next/brand';
import { PriorityIndicator, ChannelIndicator } from '@/components-next/list-components';
import { brandType, useBrandColors } from '@/theme/brand';
import type { NotificationType } from '@/types/Notification';
import { ConversationPriority } from '@/types/common';
import { Inbox } from '@/types/Inbox';
import { ConversationAdditionalAttributes } from '@/types/Conversation';

type InboxItemProps = {
  isRead: boolean;
  conversationId: number;
  sender?: {
    name: string;
    thumbnail: string;
  };
  assignee?: {
    name: string;
    thumbnail: string;
  };
  lastActivityAt: () => string;
  priority?: ConversationPriority | null;
  inbox: Inbox | null;
  additionalAttributes: ConversationAdditionalAttributes;
  pushMessageTitle: string;
  notificationType: NotificationType;
};

const AVATAR_SIZE = 44;
const UNREAD_DOT = 8;

// ChatClean (CCV2-117): Figma icon for each notification type.
export const notificationTypeIcon = (type: NotificationType): BrandIconName => {
  switch (type) {
    case 'conversation_assignment':
      return 'personAdd';
    case 'conversation_mention':
      return 'person';
    case 'conversation_creation':
      return 'newChat';
    case 'sla_missed_first_response':
    case 'sla_missed_next_response':
    case 'sla_missed_resolution':
      return 'icon4';
    default:
      return 'chatBubble';
  }
};

// ChatClean (CCV2-117): Figma notification row: type icon on a round badge, sender and time,
// the notification text and a green dot while unread.
export const InboxItemComponent = (props: InboxItemProps) => {
  const colors = useBrandColors();
  const {
    isRead,
    inbox,
    conversationId,
    sender,
    lastActivityAt,
    priority,
    additionalAttributes,
    pushMessageTitle,
    notificationType,
  } = props;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingVertical: 14,
        paddingHorizontal: 16,
      }}>
      <View
        style={{
          width: AVATAR_SIZE,
          height: AVATAR_SIZE,
          borderRadius: AVATAR_SIZE / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isRead ? colors.surfaceHigh : colors.primaryContainer,
        }}>
        <BrandIcon
          name={notificationTypeIcon(notificationType)}
          size={20}
          color={isRead ? colors.onSurface : colors.primary}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}>
          <Text
            numberOfLines={1}
            style={[brandType.label14, { color: colors.onSurface, flexShrink: 1 }]}>
            {sender?.name || ''}
            <Text style={{ color: colors.onSurfaceVariant }}>{` #${conversationId}`}</Text>
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {priority ? <PriorityIndicator {...{ priority }} /> : null}
            {inbox ? (
              <ChannelIndicator inbox={inbox} additionalAttributes={additionalAttributes} />
            ) : null}
            <Text style={[brandType.label11, { color: colors.onSurfaceVariant }]}>
              {lastActivityAt()}
            </Text>
          </View>
        </View>
        <Text
          numberOfLines={2}
          style={[brandType.body14, { color: colors.onSurfaceVariant, paddingRight: 16 }]}>
          {pushMessageTitle}
        </Text>
      </View>
      {isRead ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            position: 'absolute',
            right: 16,
            bottom: 18,
            width: UNREAD_DOT,
            height: UNREAD_DOT,
            borderRadius: UNREAD_DOT / 2,
            backgroundColor: colors.primary,
          }}
        />
      )}
    </View>
  );
};

InboxItemComponent.displayName = 'InboxItem';
export const InboxItem = React.memo(InboxItemComponent);
