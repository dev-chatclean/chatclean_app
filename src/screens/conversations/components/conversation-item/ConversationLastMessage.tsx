import React from 'react';
import { Text, View } from 'react-native';

import { CallIcon } from '@/svg-icons';
import { BrandIcon, type BrandIconName } from '@/components-next/brand';
import { Message } from '@/types';
import { CONTENT_TYPES, MESSAGE_TYPES } from '@/constants';
import i18n from '@/i18n';
import { getPlainText } from '@/utils/messageFormatterUtils';
import { getVoiceCallDisplay } from '@/utils/voiceCallUtils';
import { brandType, useBrandColors } from '@/theme/brand';

type ConversationLastMessageProps = {
  numberOfLines: number;
  lastMessage: Message;
  // ChatClean (CCV2-117): unread previews are drawn in the stronger ink.
  unread?: boolean;
};

export const ATTACHMENT_ICONS = {
  image: 'image',
  audio: 'headphones-sound-wave',
  video: 'video',
  file: 'document',
  location: 'location',
  fallback: 'link',
};

const ATTACHMENT_BRAND_ICONS: Record<string, BrandIconName> = {
  audio: 'mic',
  video: 'play',
};

const LEAD_ICON_SIZE = 16;

// ChatClean (CCV2-117): one-line preview of the Figma list, led by a note, double check or media icon.
export const ConversationLastMessage = ({
  numberOfLines,
  lastMessage: message,
  unread = false,
}: ConversationLastMessageProps) => {
  const colors = useBrandColors();
  const ink = unread ? colors.onSurface : colors.onSurfaceVariant;
  const textStyle = [brandType.body14, { flex: 1, color: ink }];

  if (message?.contentType === CONTENT_TYPES.VOICE_CALL) {
    const display = getVoiceCallDisplay(message);
    const color = display.isFailed ? colors.lost : display.isLive ? colors.primary : ink;
    return (
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <CallIcon color={color} size={14} />
        <Text numberOfLines={1} style={[brandType.body14, { flex: 1, color }]}>
          {i18n.t(display.labelKey)}
        </Text>
      </View>
    );
  }

  const { email: { subject = '' } = {} } = message?.contentAttributes || {};
  const content = getPlainText(subject || message?.content);
  const fileType = message?.attachments?.[0]?.fileType;
  const isSticker = message?.contentType === ('sticker' as Message['contentType']);
  const isOutgoing = message?.messageType === MESSAGE_TYPES.OUTGOING;

  const leadIcon: BrandIconName | null = message?.private
    ? 'lock'
    : !content && fileType
      ? (ATTACHMENT_BRAND_ICONS[fileType] ?? 'attach')
      : isOutgoing
        ? 'doubleCheck'
        : null;

  const text =
    message.content && isSticker
      ? i18n.t('CONVERSATION.ATTACHMENTS.image.CONTENT')
      : content
        ? content
        : fileType
          ? i18n.t(`CONVERSATION.ATTACHMENTS.${fileType}.CONTENT`)
          : i18n.t('CONVERSATION.NO_CONTENT');

  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {leadIcon ? (
        <BrandIcon
          name={leadIcon}
          size={LEAD_ICON_SIZE}
          color={
            leadIcon === 'lock'
              ? colors.busy
              : leadIcon === 'doubleCheck'
                ? colors.primary
                : colors.onSurfaceVariant
          }
        />
      ) : null}
      <Text numberOfLines={numberOfLines} style={textStyle}>
        {text}
      </Text>
    </View>
  );
};
