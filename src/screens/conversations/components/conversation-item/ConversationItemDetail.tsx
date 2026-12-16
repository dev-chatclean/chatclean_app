/* eslint-disable react/display-name */
import React, { memo, useState } from 'react';
import { Text, View } from 'react-native';
import { isEqual } from 'lodash';

import { Agent, Conversation, ConversationAdditionalAttributes, Label, Message } from '@/types';
import { PriorityIndicator, ChannelIndicator } from '@/components-next/list-components';
import { brandType, useBrandColors } from '@/theme/brand';
import i18n from '@/i18n';

import { ConversationLastMessage } from './ConversationLastMessage';
import { UnreadIndicator } from './UnreadIndicator';
import { SLAIndicator } from './SLAIndicator';
import { LastActivityTime } from './LastActivityTime';
import { SLA, SLAEvent } from '@/types/common/SLA';
import { Inbox } from '@/types/Inbox';
import { TypingMessage } from './TypingMessage';

type ConversationDetailSubCellProps = Pick<
  Conversation,
  'id' | 'priority' | 'labels' | 'unreadCount' | 'inboxId' | 'slaPolicyId'
> & {
  senderName: string | null;
  assignee: Agent | null;
  teamName: string | null;
  canReply: boolean;
  timestamp: number;
  lastMessage?: Message | null;
  inbox: Inbox | null;
  appliedSla: SLA | null;
  appliedSlaConversationDetails?:
    | {
        firstReplyCreatedAt: number;
        waitingSince: number;
        status: string;
      }
    | Record<string, never>;
  slaEvents?: SLAEvent[];
  additionalAttributes?: ConversationAdditionalAttributes;
  allLabels: Label[];
  typingText?: string;
  status?: string;
};

const STATUS_TAGS: Record<string, string> = {
  pending: 'FILTER.PENDING',
  snoozed: 'FILTER.SNOOZED',
  resolved: 'FILTER.RESOLVED',
};

const TAG_MAX_WIDTH = 120;

// ChatClean (CCV2-117): small pill on the right of the preview ("Novo" in the Figma); here it
// carries the state that matters most: outside the reply window, status, or the first label.
const RowTag = ({
  text,
  dotColor,
  alert,
}: {
  text: string;
  dotColor?: string;
  alert?: boolean;
}) => {
  const colors = useBrandColors();
  return (
    <View
      style={{
        maxWidth: TAG_MAX_WIDTH,
        height: 18,
        paddingHorizontal: 8,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: alert ? colors.errorContainer : colors.surfaceContainer,
      }}>
      {dotColor ? (
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dotColor }} />
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          brandType.label11,
          { flexShrink: 1, color: alert ? colors.onErrorContainer : colors.onSurfaceVariant },
        ]}>
        {text}
      </Text>
    </View>
  );
};

const checkIfPropsAreSame = (
  prev: ConversationDetailSubCellProps,
  next: ConversationDetailSubCellProps,
) => isEqual(prev, next);

export const ConversationItemDetailContent = memo((props: ConversationDetailSubCellProps) => {
  const colors = useBrandColors();
  const {
    priority,
    unreadCount,
    labels,
    canReply,
    senderName,
    timestamp,
    slaPolicyId,
    lastMessage,
    inbox,
    appliedSla,
    appliedSlaConversationDetails,
    slaEvents,
    additionalAttributes,
    allLabels,
    typingText,
    status,
  } = props;

  const [shouldShowSLA, setShouldShowSLA] = useState(true);

  // A conversation can carry a policy id without the applied SLA record being
  // serialised, so the record itself gates the indicator.
  const hasSLA = !!slaPolicyId && !!appliedSla && shouldShowSLA;
  const unread = unreadCount > 0;
  const firstLabel = allLabels.find(label => labels.includes(label.title));

  if (!lastMessage) {
    return null;
  }

  const tag = !canReply ? (
    <RowTag text={i18n.t('CHATCLEAN.CONVERSATION_CARD.OUTSIDE_WINDOW')} alert />
  ) : status && STATUS_TAGS[status] ? (
    <RowTag text={i18n.t(STATUS_TAGS[status])} />
  ) : firstLabel ? (
    <RowTag text={firstLabel.title} dotColor={firstLabel.color} />
  ) : null;

  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text
            numberOfLines={1}
            style={[brandType.label16, { flexShrink: 1, color: colors.onSurface }]}>
            {senderName}
          </Text>
          {priority ? <PriorityIndicator priority={priority} /> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {hasSLA && appliedSla ? (
            <SLAIndicator
              slaPolicyId={slaPolicyId}
              appliedSla={appliedSla}
              appliedSlaConversationDetails={
                appliedSlaConversationDetails as {
                  firstReplyCreatedAt: number;
                  waitingSince: number;
                  status: string;
                }
              }
              slaEvents={slaEvents}
              onSLAStatusChange={setShouldShowSLA}
            />
          ) : null}
          {inbox ? (
            <ChannelIndicator inbox={inbox} additionalAttributes={additionalAttributes} />
          ) : null}
          <LastActivityTime
            timestamp={timestamp}
            style={[
              brandType.label12,
              { color: unread ? colors.primary : colors.onSurfaceVariant },
            ]}
          />
        </View>
      </View>
      <View style={{ minHeight: 20, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {typingText ? (
          <TypingMessage typingText={typingText} />
        ) : (
          <ConversationLastMessage numberOfLines={1} lastMessage={lastMessage} unread={unread} />
        )}
        {unread ? <UnreadIndicator count={unreadCount} /> : tag}
      </View>
    </View>
  );
}, checkIfPropsAreSame);

ConversationItemDetailContent.displayName = 'ConversationItemDetailContent';

export const ConversationItemDetail = memo((props: ConversationDetailSubCellProps) => {
  if (!props.lastMessage) {
    return null;
  }
  return <ConversationItemDetailContent {...props} />;
}, checkIfPropsAreSame);
