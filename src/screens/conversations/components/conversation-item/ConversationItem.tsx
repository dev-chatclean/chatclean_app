/* eslint-disable react/display-name */
import React, { memo } from 'react';
import { ImageURISource, View } from 'react-native';

import {
  Agent,
  AvailabilityStatus,
  ConversationAdditionalAttributes,
  ConversationPriority,
  Label,
  Message,
} from '@/types';
import { Inbox } from '@/types/Inbox';

import { ConversationAvatar } from './ConversationAvatar';
import { ConversationItemDetail } from './ConversationItemDetail';
import { ConversationSelect } from './ConversationSelect';
import { SLA, SLAEvent } from '@/types/common/SLA';

export type ConversationItemProps = {
  // Basic info
  id: number;
  senderName: string | null;
  senderThumbnail: string | null;
  isSelected: boolean;
  unreadCount: number;
  isTyping: boolean;
  availabilityStatus: AvailabilityStatus;

  priority?: ConversationPriority | null;
  labels: string[];
  timestamp: number;
  inbox: Inbox | null;
  lastMessage?: Message | null;
  inboxId: number;
  assignee: Agent | null;
  teamName: string | null;
  canReply: boolean;

  // SLA related
  slaPolicyId?: number | null;
  appliedSla?: SLA | null;
  appliedSlaConversationDetails?:
    | {
        firstReplyCreatedAt: number;
        waitingSince: number;
        status: string;
      }
    | Record<string, never>;
  slaEvents?: SLAEvent[];

  // Additional data
  additionalAttributes?: ConversationAdditionalAttributes;

  // Conversation header state
  currentState: string;

  allLabels: Label[];

  typingText?: string;
  status?: string;
};

// ChatClean (CCV2-117): 72pt list row of the Figma: 48pt avatar, name and time, one-line preview.
export const ConversationItem = memo(
  ({
    id,
    senderName,
    senderThumbnail,
    isSelected,
    currentState,
    unreadCount,
    isTyping,
    availabilityStatus,
    priority = null,
    labels,
    timestamp,
    inbox,
    lastMessage,
    inboxId,
    assignee,
    teamName,
    canReply,
    slaPolicyId = null,
    appliedSla = null,
    appliedSlaConversationDetails = {},
    slaEvents,
    additionalAttributes,
    allLabels,
    typingText,
    status,
  }: ConversationItemProps) => {
    return (
      <View
        style={{
          minHeight: 72,
          paddingVertical: 12,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <ConversationSelect {...{ isSelected, currentState }} />
        <ConversationAvatar
          src={{ uri: senderThumbnail } as ImageURISource}
          name={senderName || ''}
          status={isTyping ? 'typing' : availabilityStatus || 'offline'}
          highlighted={unreadCount > 0}
        />
        <ConversationItemDetail
          {...{
            id,
            priority: priority,
            unreadCount,
            labels,
            assignee,
            teamName,
            canReply,
            senderName,
            timestamp,
            inbox,
            lastMessage,
            inboxId,
            appliedSla,
            appliedSlaConversationDetails,
            slaEvents,
            additionalAttributes,
            slaPolicyId,
            currentState,
            allLabels,
            typingText,
            status,
          }}
        />
      </View>
    );
  },
);
