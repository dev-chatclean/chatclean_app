import { useTailwind } from '@/theme/useTailwind';
/* eslint-disable react/display-name */
import React, { memo, useState } from 'react';
import { Text } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { isEqual } from 'lodash';

import { AnimatedNativeView, NativeView } from '@/components-next/native-components';
import { Agent, Conversation, ConversationAdditionalAttributes, Label, Message } from '@/types';

import { ConversationId } from './ConversationId';
import { ConversationLastMessage } from './ConversationLastMessage';
import { PriorityIndicator, ChannelIndicator } from '@/components-next/list-components';
import { UnreadIndicator } from './UnreadIndicator';
import { SLAIndicator } from './SLAIndicator';
import { LabelIndicator } from './LabelIndicator';
import { LastActivityTime } from './LastActivityTime';
import { SLA, SLAEvent } from '@/types/common/SLA';
import { Inbox } from '@/types/Inbox';
import { TypingMessage } from './TypingMessage';
import { IOS_LIST_TEXT, useIOSListText } from '@/utils';
import i18n from '@/i18n';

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
};

// ChatClean (CCV2-118): the channel, agent and department of a conversation as coloured chips.
const CHIP_TONES = {
  amber: 'bg-amber-100 text-amber-900',
  blue: 'bg-blue-100 text-blue-900',
  ruby: 'bg-ruby-100 text-ruby-900',
} as const;

const InfoChip = ({ text, tone }: { text: string; tone: keyof typeof CHIP_TONES }) => {
  const tailwind = useTailwind();
  return (
    <Text
      numberOfLines={1}
      style={tailwind.style(
        'max-w-[130px] px-1.5 py-0.5 rounded-md overflow-hidden text-[11px] font-inter-medium-24',
        CHIP_TONES[tone],
      )}>
      {text}
    </Text>
  );
};

const checkIfPropsAreSame = (
  prev: ConversationDetailSubCellProps,
  next: ConversationDetailSubCellProps,
) => {
  const arePropsEqual = isEqual(prev, next);
  return arePropsEqual;
};

export const ConversationItemDetailContent = memo((props: ConversationDetailSubCellProps) => {
  const tailwind = useTailwind();
  const iosText = useIOSListText();
  const {
    id: conversationId,
    priority,
    unreadCount,
    labels,
    assignee,
    teamName,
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
  } = props;

  const [shouldShowSLA, setShouldShowSLA] = useState(true);

  const hasPriority = priority !== null;

  const hasLabels = labels.length > 0;

  // A conversation can carry a policy id without the applied SLA record being
  // serialised, so the record itself gates the indicator.
  const hasSLA = !!slaPolicyId && !!appliedSla && shouldShowSLA;

  if (!lastMessage) {
    return null;
  }

  return (
    <NativeView style={tailwind.style('flex-1 gap-1 py-3', iosText ? 'pr-2.5' : '')}>
      <AnimatedNativeView
        style={tailwind.style(
          'flex flex-row justify-between items-center',
          iosText ? 'h-[22px]' : 'h-[24px]',
        )}>
        <AnimatedNativeView
          style={tailwind.style(
            'flex flex-row flex-1 items-center gap-[5px] mr-2',
            iosText ? 'h-[22px]' : 'h-[24px]',
          )}>
          <Text
            numberOfLines={1}
            style={tailwind.style(
              'flex-shrink text-base font-inter-medium-24 tracking-[0.24px] text-gray-950 capitalize',
              iosText && IOS_LIST_TEXT.title,
              iosText && (unreadCount > 0 ? IOS_LIST_TEXT.unreadTitle : IOS_LIST_TEXT.readTitle),
            )}>
            {senderName}
          </Text>
          <NativeView style={tailwind.style('flex-shrink-0')}>
            <ConversationId id={conversationId} />
          </NativeView>
        </AnimatedNativeView>
        <AnimatedNativeView
          style={tailwind.style('flex flex-row flex-shrink-0 items-center gap-2')}>
          {hasPriority ? <PriorityIndicator {...{ priority }} /> : null}
          {inbox && <ChannelIndicator inbox={inbox} additionalAttributes={additionalAttributes} />}
          <LastActivityTime timestamp={timestamp} />
        </AnimatedNativeView>
      </AnimatedNativeView>
      <AnimatedNativeView style={tailwind.style('flex flex-row items-center gap-2')}>
        {typingText ? (
          <TypingMessage typingText={typingText} />
        ) : (
          <ConversationLastMessage numberOfLines={1} lastMessage={lastMessage as Message} />
        )}
        {unreadCount >= 1 && (
          <NativeView style={tailwind.style('flex-shrink-0')}>
            <UnreadIndicator count={unreadCount} />
          </NativeView>
        )}
      </AnimatedNativeView>
      <AnimatedNativeView style={tailwind.style('flex flex-row flex-wrap items-center gap-1.5')}>
        {hasSLA && appliedSla && (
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
        )}
        {inbox && <InfoChip text={inbox.name} tone="amber" />}
        {assignee?.name ? <InfoChip text={assignee.name} tone="blue" /> : null}
        {teamName ? <InfoChip text={teamName} tone="ruby" /> : null}
        {hasLabels && <LabelIndicator labels={labels} allLabels={allLabels} />}
      </AnimatedNativeView>
      {!canReply && (
        <Text style={tailwind.style('text-[13px] font-inter-medium-24 text-ruby-900')}>
          {i18n.t('CHATCLEAN.CONVERSATION_CARD.OUTSIDE_WINDOW')}
        </Text>
      )}
    </NativeView>
  );
}, checkIfPropsAreSame);

ConversationItemDetailContent.displayName = 'ConversationItemDetailContent';

export const ConversationItemDetail = memo((props: ConversationDetailSubCellProps) => {
  const tailwind = useTailwind();
  if (!props.lastMessage) {
    return null;
  }
  return (
    <AnimatedNativeView
      layout={LinearTransition.springify().mass(1).damping(21).stiffness(115)}
      style={tailwind.style('flex-1')}>
      <ConversationItemDetailContent {...props} />
    </AnimatedNativeView>
  );
}, checkIfPropsAreSame);
