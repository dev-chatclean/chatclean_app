import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Channel, Message } from '@/types';
import Animated from 'react-native-reanimated';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { useChatWindowContext } from '@/context';
import { conversationActions } from '@/store/conversation/conversationActions';
import { IOS_DESIGN, isPhoneNumberName, unixTimestampToReadableTime, useHaptic } from '@/utils';
import {
  ComposedBubble,
  CallBubble,
  DeliveryStatus,
  TextBubble,
  ActivityBubble,
  // LocationBubble,
  // ImageBubble,
  // AudioBubble,
  // VideoBubble,
  // FileBubble,
  EmailBubble,
  UnsupportedBubble,
  MessageError,
} from '../message-components';
import { showToast } from '@/utils/toastUtils';
import {
  // ATTACHMENT_TYPES,
  MESSAGE_STATUS,
  MESSAGE_VARIANTS,
  ORIENTATION,
  SENDER_TYPES,
  TEXT_MAX_WIDTH,
  CONTENT_TYPES,
  MESSAGE_TYPES,
} from '@/constants';
import i18n from '@/i18n';
import Clipboard from '@react-native-clipboard/clipboard';
import { CopyIcon, Trash, ReplyIcon, TranslateIcon } from '@/svg-icons';
import { setQuoteMessage } from '@/store/conversation/sendMessageSlice';
import { inboxSupportsReplyTo, isAWhatsAppChannel } from '@/utils';
import { MenuOption, MessageMenu } from '../message-menu';
import { View, Text } from 'react-native';
import { useContainerWidth } from '@/context';
import { confirmReport } from '@/screens/moderation/messageReports';
import { BrandIcon } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import { useTargetMessageAnimation } from './useTargetMessageAnimation';
import { useMessageEntrance } from './useMessageEntrance';
import { usePaneRightInset } from '@/navigation/split/usePaneRightInset';
import { useIsInDetailPane } from '@/navigation/split/SplitViewContext';

// import { ImageMetadata } from '@/types';

const BOT_SENDER_TYPES: string[] = [SENDER_TYPES.AGENT_BOT, SENDER_TYPES.CAPTAIN_ASSISTANT];

const isBotSender = (senderType?: string) => !!senderType && BOT_SENDER_TYPES.includes(senderType);

// Captain assistants are serialized with `avatarUrl`, the other sender types with `thumbnail`.
const senderAvatarSource = (sender: Message['sender']) => {
  if (!sender) {
    return null;
  }
  const avatarUrl = 'avatarUrl' in sender ? sender.avatarUrl : null;
  const thumbnail = 'thumbnail' in sender ? sender.thumbnail : null;
  return avatarUrl || thumbnail || null;
};

const firstName = (name?: string | null) => {
  const trimmed = (name || '').trim();
  return isPhoneNumberName(trimmed) ? trimmed : trimmed.split(/\s+/)[0];
};

// Upper-cases the first character of each word; caseless scripts and emoji are unchanged.
const capitalizeWords = (text: string) =>
  text.replace(
    /(^|\s)(\S)/gu,
    (_, space: string, char: string) => space + char.toLocaleUpperCase(),
  );

type MessageComponentProps = {
  item: Message;
  index: number;
  isEmailInbox: boolean;
  currentUserId: number;
  isTargetMessage?: boolean;
};

type MessageWrapperProps = {
  children: React.ReactNode;
  item: Message;
  orientation: string;
  shouldGroupWithPrevious: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  avatarInfo: { name: string | null | undefined; src?: any; isBot?: boolean }; // Updated type
  getMenuOptions: (message: Message) => MenuOption[];
  variant: string;
  channel?: Channel;
  isTargetMessage?: boolean;
  onRetry: () => void;
  canSendPublicReply: boolean;
  isOwnMessage?: boolean;
};

// ChatClean (CCV2-117): Figma bubbles. Incoming on the neutral bubble with the sharp corner on
// the top left, outgoing on the green bubble with it on the top right, notes on amber.
const NOTE_BORDER = 'rgba(217, 119, 6, 0.35)';
const BUBBLE_RADIUS = 16;
const BUBBLE_CORNER = 4;

const MessageWrapper = ({
  children,
  item,
  orientation,
  shouldGroupWithPrevious,
  avatarInfo,
  getMenuOptions,
  variant,
  channel,
  isTargetMessage = false,
  onRetry,
  canSendPublicReply,
  isOwnMessage = false,
}: MessageWrapperProps) => {
  const tailwind = useTailwind();
  const colors = useBrandColors();
  const paneRightInset = usePaneRightInset();
  const isInPane = useIsInDetailPane();
  const containerWidth = useContainerWidth();
  const { zoomStyle, highlightStyle } = useTargetMessageAnimation({
    isTargetMessage,
  });
  const entering = useMessageEntrance(item.id);

  const flexOrientationClass = () => {
    const map = {
      [ORIENTATION.LEFT]: 'items-start',
      [ORIENTATION.RIGHT]: 'items-end',
      [ORIENTATION.CENTER]: 'items-center',
    };
    return map[orientation];
  };

  const windowWidth = containerWidth - paneRightInset;
  // 24 is the list padding (12 + 12).
  const EMAIL_WIDTH = windowWidth - 24;
  const textMaxWidth = isInPane
    ? Math.max(TEXT_MAX_WIDTH, Math.round(windowWidth * 0.8))
    : TEXT_MAX_WIDTH;

  // Only the search-target row animates, so only it needs an Animated.View.
  const BubbleContainer = isTargetMessage ? Animated.View : View;

  const isRight = orientation === ORIENTATION.RIGHT;
  const isFirstOfRun = IOS_DESIGN ? !item.sameSenderAsAbove : !shouldGroupWithPrevious;
  const isError = variant === MESSAGE_VARIANTS.ERROR;
  const isNote = variant === MESSAGE_VARIANTS.PRIVATE;
  const isUnsupported = variant === MESSAGE_VARIANTS.UNSUPPORTED;
  const isOutgoingTone =
    variant === MESSAGE_VARIANTS.AGENT ||
    variant === MESSAGE_VARIANTS.BOT ||
    variant === MESSAGE_VARIANTS.TEMPLATE ||
    (variant === MESSAGE_VARIANTS.EMAIL && isRight);

  const bubbleColors = isNote
    ? { backgroundColor: colors.noteBubble, borderWidth: 1, borderColor: NOTE_BORDER }
    : isError || isUnsupported
      ? null
      : isOutgoingTone
        ? { backgroundColor: colors.outgoingBubble }
        : { backgroundColor: colors.incomingBubble, borderWidth: 1, borderColor: colors.outline };
  const metaColor = isError ? '#FFFFFF' : isNote ? colors.onNoteBubble : colors.onSurfaceVariant;

  const showNameAbove = isFirstOfRun && !!avatarInfo.name && isRight && !isOwnMessage && !isNote;

  return (
    <Animated.View
      entering={entering}
      style={tailwind.style(flexOrientationClass(), isFirstOfRun ? 'mt-2.5' : 'mt-[2px]')}>
      {showNameAbove ? (
        <Text
          numberOfLines={1}
          style={[brandType.label11, { marginBottom: 2, marginRight: 4, color: metaColor }]}>
          {capitalizeWords(firstName(avatarInfo.name))}
        </Text>
      ) : null}
      <MessageMenu menuOptions={getMenuOptions(item)}>
        <BubbleContainer style={[tailwind.style('relative'), isTargetMessage && zoomStyle]}>
          <View
            style={[
              tailwind.style(
                'relative px-3.5 py-2.5 overflow-hidden',
                `${variant === MESSAGE_VARIANTS.EMAIL ? `max-w-[${EMAIL_WIDTH}px]` : `max-w-[${textMaxWidth}px]`}`,
                isError ? 'bg-ruby-700' : '',
                isUnsupported ? 'bg-amber-100 border border-dashed border-amber-700' : '',
              ),
              bubbleColors,
              {
                borderRadius: BUBBLE_RADIUS,
                borderTopLeftRadius: !isRight && isFirstOfRun ? BUBBLE_CORNER : BUBBLE_RADIUS,
                borderTopRightRadius: isRight && isFirstOfRun ? BUBBLE_CORNER : BUBBLE_RADIUS,
                shadowColor: '#000000',
                shadowOpacity: 0.05,
                shadowRadius: 2,
                shadowOffset: { width: 0, height: 1 },
              },
            ]}>
            {children}
            {/* Highlight overlay for target message */}
            {isTargetMessage && (
              <Animated.View
                style={[tailwind.style('absolute inset-0 bg-white rounded-2xl'), highlightStyle]}
                pointerEvents="none"
              />
            )}
            <View
              style={{
                marginTop: 4,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 4,
              }}>
              {isNote ? <BrandIcon name="lock" size={12} color={metaColor} /> : null}
              <Text style={[brandType.label11, { color: metaColor }]}>
                {unixTimestampToReadableTime(item.createdAt)}
              </Text>
              <DeliveryStatus
                isPrivate={item.private}
                status={item.status}
                messageType={item.messageType}
                channel={channel}
                sourceId={item.sourceId}
                errorMessage={item.contentAttributes?.externalError || ''}
                deliveredColor={`text-[${colors.onSurfaceVariant}]`}
                sentColor={`text-[${colors.onSurfaceVariant}]`}
                readColor={`text-[${colors.primary}]`}
              />
            </View>
          </View>
        </BubbleContainer>
      </MessageMenu>
      {item.status === MESSAGE_STATUS.FAILED ? (
        <MessageError
          message={item}
          orientation={orientation}
          onRetry={onRetry}
          canSendPublicReply={canSendPublicReply}
        />
      ) : null}
    </Animated.View>
  );
};

export const MessageComponent = (props: MessageComponentProps) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const { item, currentUserId, isEmailInbox, isTargetMessage = false } = props;
  const { messageType, contentType, status, sender, groupWithPrevious, senderId, senderType } =
    item;

  const hapticSelection = useHaptic();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const channel = conversation?.channel || conversation?.meta?.channel;
  const { inboxId } = conversation || {};
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));

  const variant = () => {
    if (item.private) return MESSAGE_VARIANTS.PRIVATE;
    if (isEmailInbox) {
      const emailInboxTypes = [MESSAGE_TYPES.INCOMING, MESSAGE_TYPES.OUTGOING];
      if (emailInboxTypes.includes(messageType)) {
        return MESSAGE_VARIANTS.EMAIL;
      }
    }
    if (contentType === CONTENT_TYPES.INCOMING_EMAIL) {
      return MESSAGE_VARIANTS.EMAIL;
    }
    if (status === MESSAGE_STATUS.FAILED) return MESSAGE_VARIANTS.ERROR;
    if (item.contentAttributes?.isUnsupported) return MESSAGE_VARIANTS.UNSUPPORTED;

    const isBot = !sender || isBotSender(sender.type);
    if (isBot && messageType === MESSAGE_TYPES.OUTGOING) {
      return MESSAGE_VARIANTS.BOT;
    }

    const variants = {
      [MESSAGE_TYPES.INCOMING]: MESSAGE_VARIANTS.USER,
      [MESSAGE_TYPES.ACTIVITY]: MESSAGE_VARIANTS.ACTIVITY,
      [MESSAGE_TYPES.OUTGOING]: MESSAGE_VARIANTS.AGENT,
      [MESSAGE_TYPES.TEMPLATE]: MESSAGE_VARIANTS.TEMPLATE,
    };

    return variants[messageType] || MESSAGE_VARIANTS.USER;
  };

  // ChatClean (CCV2-117): incoming bubbles are no longer filled green, so their content takes
  // the neutral (agent) ink; the wrapper still gets the real variant for the bubble colour.
  const contentVariant = () =>
    variant() === MESSAGE_VARIANTS.USER ? MESSAGE_VARIANTS.AGENT : variant();

  const handleCopyMessage = (content: string) => {
    hapticSelection?.();
    if (content) {
      Clipboard.setString(content);
      showToast({ message: i18n.t('CONVERSATION.COPY_MESSAGE') });
    }
  };

  const handleDeleteMessage = async (messageId: number) => {
    await dispatch(conversationActions.deleteMessage({ conversationId, messageId }));
    showToast({ message: i18n.t('CONVERSATION.DELETE_MESSAGE_SUCCESS') });
  };

  const handleQuoteReply = (message: Message) => {
    dispatch(setQuoteMessage(message));
  };

  // Mirrors the condition the reply box uses to decide between reply and note mode, so the retry
  // button is offered exactly where a public reply could still be composed.
  const canSendPublicReply = !!conversation?.canReply || isAWhatsAppChannel(inbox);

  const handleRetryMessage = async () => {
    hapticSelection?.();
    try {
      await dispatch(conversationActions.retryMessage(item)).unwrap();
    } catch {
      showToast({ message: i18n.t('CONVERSATION.RETRY_MESSAGE_ERROR') });
    }
  };

  const handleTranslateMessage = async (messageId: number) => {
    hapticSelection?.();
    const targetLanguage = i18n.locale?.split('_')[0] || 'en';
    try {
      await dispatch(
        conversationActions.translateMessage({ conversationId, messageId, targetLanguage }),
      ).unwrap();
      showToast({ message: i18n.t('CONVERSATION.TRANSLATE_SUCCESS') });
    } catch {
      showToast({ message: i18n.t('CONVERSATION.TRANSLATE_ERROR') });
    }
  };

  const getMenuOptions = (message: Message): MenuOption[] => {
    const {
      messageType,
      content,
      attachments,
      private: isPrivate,
      status: messageStatus,
    } = message;
    const hasText = !!content;
    const hasAttachments = !!(attachments && attachments.length > 0);
    const isDeleted = message.contentAttributes?.deleted;
    const isFailedOrProcessing =
      messageStatus === MESSAGE_STATUS.FAILED || messageStatus === MESSAGE_STATUS.PROGRESS;

    const menuOptions: MenuOption[] = [];
    if (messageType === MESSAGE_TYPES.ACTIVITY || isDeleted) {
      return [];
    }

    if (hasText) {
      menuOptions.push({
        title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.COPY'),
        icon: <CopyIcon />,
        handleOnPressMenuOption: () => handleCopyMessage(content),
        destructive: false,
      });

      const targetLanguage = i18n.locale?.split('_')[0] || 'en';
      const hasTranslationForLocale = !!message.contentAttributes?.translations?.[targetLanguage];
      if (!hasTranslationForLocale) {
        menuOptions.push({
          title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.TRANSLATE'),
          icon: <TranslateIcon />,
          handleOnPressMenuOption: () => handleTranslateMessage(message.id),
          destructive: false,
        });
      }
    }

    if (!isPrivate && !isFailedOrProcessing && inboxSupportsReplyTo(inbox).outgoing) {
      menuOptions.push({
        title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.REPLY'),
        icon: <ReplyIcon />,
        handleOnPressMenuOption: () => handleQuoteReply(message),
        destructive: false,
      });
    }

    if (!isFailedOrProcessing && !isMyMessage() && message.id > 0) {
      menuOptions.push({
        title: i18n.t('CHATCLEAN.MODERATION.REPORT'),
        icon: <BrandIcon name="messageAlert" color={tailwind.color('text-red-700')!} />,
        handleOnPressMenuOption: () => confirmReport({ conversationId }, message.id),
        destructive: true,
      });
    }

    if (hasAttachments || hasText) {
      menuOptions.push({
        title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.DELETE_MESSAGE'),
        icon: <Trash />,
        handleOnPressMenuOption: () => handleDeleteMessage(message.id),
        destructive: true,
      });
    }

    return menuOptions;
  };

  const isMyMessage = () => {
    if (status === MESSAGE_STATUS.PROGRESS && messageType === MESSAGE_TYPES.OUTGOING) {
      return true;
    }

    const senderIdentifier = senderId ?? sender?.id;
    const senderTypeValue = senderType ?? sender?.type;

    if (!senderTypeValue || !senderIdentifier) {
      return false;
    }

    return (
      senderTypeValue.toLowerCase() === SENDER_TYPES.USER.toLowerCase() &&
      currentUserId === senderIdentifier
    );
  };

  // ChatClean (CCV2-117): as in the Figma, everything the team sends sits on the right.
  const orientation = () => {
    if (messageType === MESSAGE_TYPES.ACTIVITY) return ORIENTATION.CENTER;
    if (messageType === MESSAGE_TYPES.OUTGOING || messageType === MESSAGE_TYPES.TEMPLATE)
      return ORIENTATION.RIGHT;
    if (isMyMessage()) return ORIENTATION.RIGHT;
    return ORIENTATION.LEFT;
  };

  const shouldGroupWithPrevious = () => {
    if (status === MESSAGE_STATUS.FAILED) return false;
    return groupWithPrevious ?? false;
  };

  const avatarInfo = () => {
    if (!sender || isBotSender(sender.type)) {
      return {
        name: i18n.t('CONVERSATION.BOT'),
        isBot: true,
      };
    }

    return {
      name: sender?.name || '',
      src: {
        uri: senderAvatarSource(sender),
      },
    };
  };
  // TODO: Add this once we have a proper way to render single attachments
  // const renderSingleAttachment = (attachment: ImageMetadata) => {
  //   switch (attachment.fileType) {
  //     case ATTACHMENT_TYPES.LOCATION:
  //       return (
  //         <LocationBubble
  //           latitude={attachment.coordinatesLat ?? 0}
  //           longitude={attachment.coordinatesLong ?? 0}
  //           variant={variant()}
  //         />
  //       );
  //     case ATTACHMENT_TYPES.IMAGE:
  //       return <ImageBubble imageSrc={attachment.dataUrl} />;
  //     case ATTACHMENT_TYPES.AUDIO:
  //       return <AudioBubble audioSrc={attachment.dataUrl} variant={variant()} />;
  //     case ATTACHMENT_TYPES.VIDEO:
  //       return <VideoBubble videoSrc={attachment.dataUrl} />;
  //     case ATTACHMENT_TYPES.FILE:
  //       return <FileBubble fileSrc={attachment.dataUrl} variant={variant()} />;
  //     default:
  //       return <TextBubble item={item} variant={variant()} />;
  //   }
  // };

  const renderMessageContent = () => {
    if (messageType === MESSAGE_TYPES.ACTIVITY) {
      return <ActivityBubble text={item.content} timeStamp={item.createdAt} />;
    }

    const attachments = item.attachments;
    const isReplyMessage = item.contentAttributes?.inReplyTo;
    const isUnsupported = item.contentAttributes?.isUnsupported;
    let messageContent;

    if (isUnsupported) {
      messageContent = <UnsupportedBubble />;
    } else if (contentType === CONTENT_TYPES.VOICE_CALL) {
      messageContent = <CallBubble item={item} variant={contentVariant()} />;
    } else if (contentType === CONTENT_TYPES.INCOMING_EMAIL) {
      messageContent = <EmailBubble item={item} variant={variant()} orientation={orientation()} />;
    } else if (isEmailInbox && !item.private) {
      messageContent = <EmailBubble item={item} variant={variant()} orientation={orientation()} />;
    }
    // TODO: Add this once we have a proper way to render single attachments
    // else if (attachments?.length === 1 && !item.content && !isReplyMessage) {
    //   messageContent = renderSingleAttachment(attachments[0]);
    // }
    else if (attachments?.length >= 1 || isReplyMessage) {
      messageContent = (
        <ComposedBubble item={item} variant={contentVariant()} orientation={orientation()} />
      );
    } else if (item.content) {
      messageContent = <TextBubble item={item} variant={contentVariant()} />;
    } else {
      return <View />;
    }

    return (
      <MessageWrapper
        item={item}
        orientation={orientation()}
        shouldGroupWithPrevious={shouldGroupWithPrevious()}
        isOwnMessage={isMyMessage()}
        avatarInfo={avatarInfo()}
        getMenuOptions={getMenuOptions}
        variant={variant()}
        channel={channel}
        isTargetMessage={isTargetMessage}
        onRetry={handleRetryMessage}
        canSendPublicReply={canSendPublicReply}>
        {messageContent}
      </MessageWrapper>
    );
  };

  return renderMessageContent();
};
