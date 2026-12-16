import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo } from 'react';
import { ImageSourcePropType, Keyboard, Pressable, StatusBar, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Avatar, Icon, getInitials } from '@/components-next';
import { BrandIcon } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import {
  ChevronLeft,
  CheckCircleIcon,
  CloseIcon,
  InfoCircleIcon,
  ReopenCircleIcon,
  Overflow,
  PhoneOutlineIcon,
  SLAIcon,
} from '@/svg-icons';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { ChatDropdownMenu, DashboardList } from './DropdownMenu';
import { SLAEvent } from '@/types/common';
import { useRefsContext } from '@/context';
import { SlaEvents } from './SlaEvents';
import { IOS_DESIGN, useSideTabBarLayout } from '@/utils';
import { useIsInDetailPane, useSplitView } from '@/navigation/split/SplitViewContext';
import { useSideToolbar } from '@/context';
import { SideToolbarButton } from '@/components-next/side-toolbar';
import { usePaneRightInset } from '@/navigation/split/usePaneRightInset';
import { useIsColumnOpen } from '@/navigation/split/columnOpenStore';
import { FloatingSlaPill } from './FloatingSlaPill';

type ChatHeaderProps = {
  name: string;
  imageSrc: ImageSourcePropType;
  isOpen?: boolean;
  isResolved: boolean;
  showDetailsRow?: boolean;
  inboxName?: string;
  channelIcon?: React.ReactNode;
  isSlaMissed?: boolean;
  hasSla?: boolean;
  slaType?: string;
  slaEvents?: SLAEvent[];
  dashboardsList: DashboardList[];
  statusText?: string;
  slaTime?: string;
  showCallButton?: boolean;
  isCallDisabled?: boolean;
  onCallPress?: () => void;
  onBackPress: () => void;
  onContactDetailsPress: () => void;
  onToggleChatStatus: () => void;
  onTransferPress?: () => void;
  onOpenActions?: () => void;
  isContactOnline?: boolean;
};

const TOOLBAR_STROKE = 1.5;
const HEADER_BUTTON = 36;
const HEADER_AVATAR = 36;

// ChatClean (CCV2-117): round 36pt button of the green chat header.
const HeaderButton = ({
  label,
  onPress,
  disabled,
  children,
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={4}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => ({
      width: HEADER_BUTTON,
      height: HEADER_BUTTON,
      borderRadius: HEADER_BUTTON / 2,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: disabled ? 0.4 : 1,
      backgroundColor: pressed ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
    })}>
    {children}
  </Pressable>
);

const SLA_SHEET_SIZE = IOS_DESIGN
  ? { autoSize: true, maxWidth: 440 }
  : { detents: [0.36], maxWidth: 440 };

export const ChatHeader = ({
  name,
  imageSrc,
  isResolved,
  isOpen = !isResolved,
  showDetailsRow = true,
  inboxName,
  channelIcon,
  slaEvents,
  isSlaMissed,
  hasSla,
  slaType,
  statusText,
  slaTime,
  dashboardsList,
  showCallButton = false,
  isCallDisabled = false,
  onCallPress,
  onBackPress,
  onContactDetailsPress,
  onToggleChatStatus,
  onTransferPress,
  onOpenActions,
  isContactOnline = false,
}: ChatHeaderProps) => {
  const tailwind = useTailwind();
  const colors = useBrandColors();
  const { slaEventsSheetRef } = useRefsContext();

  const isInPane = useIsInDetailPane();
  const sideTabBar = useSideTabBarLayout();
  const hasSideToolbar = isInPane || sideTabBar !== null;
  const paneRightInset = usePaneRightInset();
  const statusLabel = isOpen
    ? i18n.t('CONVERSATION.RESOLVE')
    : isResolved
      ? i18n.t('CONVERSATION.REOPEN')
      : i18n.t('CONVERSATION.OPEN');
  const { chatPagerView } = useRefsContext();
  const isOnActionsPage = !showDetailsRow;
  const paneMenuList = useMemo(() => dashboardsList.filter(item => !!item.url), [dashboardsList]);
  const splitView = useSplitView();
  const isColumnOpen = useIsColumnOpen();
  const isContactOpen = isColumnOpen ?? !!splitView?.isSecondaryOpen;
  const toolbarItems = useMemo(
    () =>
      isContactOpen ? (
        <SideToolbarButton
          icon={
            <ChevronLeft stroke={tailwind.color('text-gray-950')} strokeWidth={TOOLBAR_STROKE} />
          }
          iconSize={24}
          onPress={() => splitView?.closeSecondary()}
          accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
        />
      ) : isOnActionsPage ? (
        <SideToolbarButton
          icon={
            <ChevronLeft stroke={tailwind.color('text-gray-950')} strokeWidth={TOOLBAR_STROKE} />
          }
          iconSize={24}
          onPress={() => chatPagerView.current?.setPage(0)}
          accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK_TO_MESSAGES')}
        />
      ) : (
        <>
          {isInPane && splitView?.isContactInListPane ? (
            <SideToolbarButton
              icon={
                <ChevronLeft
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              }
              iconSize={24}
              onPress={splitView.closeContactInListPane}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
            />
          ) : isInPane ? (
            <SideToolbarButton
              icon={<CloseIcon stroke={tailwind.color('text-gray-950')} strokeWidth={1.2} />}
              iconSize={28}
              onPress={onBackPress}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.CLOSE')}
            />
          ) : (
            <SideToolbarButton
              icon={
                <ChevronLeft
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              }
              iconSize={24}
              onPress={onBackPress}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
            />
          )}
          {showCallButton ? (
            <SideToolbarButton
              icon={
                <PhoneOutlineIcon
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              }
              iconSize={24}
              onPress={onCallPress}
              disabled={isCallDisabled}
              accessibilityLabel={i18n.t('CONTACT_DETAILS.CALL')}
            />
          ) : null}
          <SideToolbarButton
            icon={
              isOpen ? (
                <CheckCircleIcon
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              ) : (
                <ReopenCircleIcon
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              )
            }
            iconSize={24}
            onPress={onToggleChatStatus}
            accessibilityLabel={statusLabel}
          />
          {onOpenActions ? (
            <SideToolbarButton
              icon={
                <InfoCircleIcon
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              }
              iconSize={24}
              onPress={onOpenActions}
              accessibilityLabel={i18n.t('CONVERSATION_ACTION.TITLE')}
            />
          ) : null}
          {paneMenuList.length > 0 ? (
            <ChatDropdownMenu dropdownMenuList={paneMenuList} plainTrigger>
              <SideToolbarButton
                icon={<Overflow stroke={tailwind.color('text-gray-950')} strokeWidth={1.3} />}
                iconSize={26}
                accessibilityLabel={i18n.t('CONVERSATION.HEADER.MORE')}
              />
            </ChatDropdownMenu>
          ) : null}
        </>
      ),
    [
      isContactOpen,
      splitView,
      isOnActionsPage,
      chatPagerView,
      isInPane,
      onBackPress,
      showCallButton,
      onCallPress,
      isCallDisabled,
      isOpen,
      onToggleChatStatus,
      statusLabel,
      onOpenActions,
      paneMenuList,
      tailwind,
    ],
  );
  const actionsInToolbar = useSideToolbar(toolbarItems, hasSideToolbar) && hasSideToolbar;

  const toggleSlaEventsSheet = () => {
    Keyboard.dismiss();
    slaEventsSheetRef.current?.present();
  };

  if (actionsInToolbar) {
    return (
      <Animated.View>
        <Animated.View
          style={[
            tailwind.style('flex-row items-center gap-3 px-4 pt-0.5 pb-3'),
            { paddingRight: 16 + paneRightInset },
          ]}>
          <Pressable
            onPress={onContactDetailsPress}
            accessibilityRole="button"
            style={[tailwind.style('flex-row items-center gap-3'), { flexShrink: 1 }]}>
            <Avatar size="xl" initialsClassName="text-[11px]" src={imageSrc} name={name} />
            <Animated.View style={{ flexShrink: 1 }}>
              <Animated.Text
                numberOfLines={1}
                style={tailwind.style(
                  'text-[17px] leading-[22px] font-inter-semibold-20 text-gray-950',
                )}>
                {name}
              </Animated.Text>
              {inboxName ? (
                <Animated.View style={tailwind.style('flex-row items-center gap-1')}>
                  {channelIcon ? <Icon icon={channelIcon} size={13} /> : null}
                  <Animated.Text
                    numberOfLines={1}
                    style={tailwind.style(
                      'flex-shrink text-[13px] leading-[18px] font-inter-normal-20 text-gray-700',
                    )}>
                    {inboxName}
                  </Animated.Text>
                </Animated.View>
              ) : null}
            </Animated.View>
          </Pressable>
          <Animated.View style={tailwind.style('flex-1')} />
          {hasSla ? (
            <Pressable
              hitSlop={8}
              onPress={toggleSlaEventsSheet}
              accessibilityRole="button"
              style={tailwind.style('flex-row items-center gap-1')}>
              <Icon icon={<SLAIcon color={isSlaMissed ? '#E13D45' : '#858585'} />} size={16} />
              {slaType ? (
                <Animated.Text
                  style={tailwind.style(
                    'text-[15px] font-inter-medium-24',
                    isSlaMissed ? 'text-ruby-800' : 'text-gray-950',
                  )}>
                  {slaTime ? `${slaType}: ${slaTime}` : slaType}
                </Animated.Text>
              ) : null}
            </Pressable>
          ) : null}
        </Animated.View>
        <Sheet ref={slaEventsSheetRef} {...SLA_SHEET_SIZE}>
          <SlaEvents slaEvents={slaEvents} statusText={statusText ?? ''} isMissed={isSlaMissed} />
        </Sheet>
      </Animated.View>
    );
  }

  // ChatClean (CCV2-117): green Figma header on phones: back, avatar with name and channel,
  // then transfer, resolve and more.
  const slaLabel = hasSla && slaType ? (slaTime ? `${slaType}: ${slaTime}` : slaType) : null;
  const subtitle = [inboxName, isContactOnline ? i18n.t('CHATCLEAN.CHAT.ONLINE') : null]
    .filter(Boolean)
    .join(' · ');
  const ink = colors.onChatHeader;
  return (
    <Animated.View style={{ zIndex: 10, backgroundColor: colors.chatHeader }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.chatHeader} />
      <Animated.View
        style={{
          minHeight: 52,
          paddingVertical: 6,
          paddingHorizontal: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          borderBottomWidth: 1,
          borderBottomColor: colors.outline,
        }}>
        <HeaderButton
          label={i18n.t(
            isOnActionsPage ? 'CONVERSATION.HEADER.BACK_TO_MESSAGES' : 'CONVERSATION.HEADER.BACK',
          )}
          onPress={isOnActionsPage ? () => chatPagerView.current?.setPage(0) : onBackPress}>
          <BrandIcon name="arrowBack" size={24} color={ink} />
        </HeaderButton>
        <Pressable
          onPress={onContactDetailsPress}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 2,
            paddingHorizontal: 4,
            borderRadius: 16,
            backgroundColor: pressed ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
          })}>
          <View style={{ width: HEADER_AVATAR, height: HEADER_AVATAR }}>
            <Avatar
              size="xl"
              src={imageSrc}
              name={name}
              style={{
                width: HEADER_AVATAR,
                height: HEADER_AVATAR,
                borderRadius: HEADER_AVATAR / 2,
                backgroundColor: colors.chatHeaderAvatar,
              }}
              fallback={
                <Text
                  numberOfLines={1}
                  allowFontScaling={false}
                  style={[brandType.label14, { color: colors.onChatHeaderAvatar }]}>
                  {getInitials(name) ?? ''}
                </Text>
              }
            />
            {isContactOnline ? (
              <View
                style={{
                  position: 'absolute',
                  right: -1,
                  bottom: -1,
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  borderWidth: 2,
                  borderColor: colors.chatHeader,
                  backgroundColor: colors.chatHeaderAccent,
                }}
              />
            ) : null}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[brandType.label16, { color: ink }]}>
              {name}
            </Text>
            {subtitle ? (
              <Text
                numberOfLines={1}
                style={[brandType.label11, { color: colors.onChatHeaderVariant }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>
        {isOnActionsPage ? null : (
          <>
            {showCallButton ? (
              <HeaderButton
                label={i18n.t('CONTACT_DETAILS.CALL')}
                onPress={onCallPress}
                disabled={isCallDisabled}>
                <PhoneOutlineIcon stroke={ink} strokeWidth={TOOLBAR_STROKE} />
              </HeaderButton>
            ) : null}
            {onTransferPress ? (
              <HeaderButton label={i18n.t('CHATCLEAN.TRANSFER.ACTION')} onPress={onTransferPress}>
                <BrandIcon name="transfer" size={24} color={ink} />
              </HeaderButton>
            ) : null}
            <HeaderButton label={statusLabel} onPress={onToggleChatStatus}>
              <BrandIcon
                name={isOpen ? 'resolve' : 'sync'}
                size={24}
                color={colors.chatHeaderAccent}
              />
            </HeaderButton>
            {dashboardsList.length > 0 ? (
              <ChatDropdownMenu dropdownMenuList={dashboardsList} plainTrigger>
                <View
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('CONVERSATION.HEADER.MORE')}
                  style={{
                    width: HEADER_BUTTON,
                    height: HEADER_BUTTON,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <BrandIcon name="moreVert" size={24} color={ink} />
                </View>
              </ChatDropdownMenu>
            ) : null}
          </>
        )}
      </Animated.View>
      {slaLabel && !isOnActionsPage ? (
        <FloatingSlaPill label={slaLabel} isMissed={!!isSlaMissed} onPress={toggleSlaEventsSheet} />
      ) : null}
      <Sheet ref={slaEventsSheetRef} {...SLA_SHEET_SIZE}>
        <SlaEvents slaEvents={slaEvents} statusText={statusText ?? ''} isMissed={isSlaMissed} />
      </Sheet>
    </Animated.View>
  );
};
