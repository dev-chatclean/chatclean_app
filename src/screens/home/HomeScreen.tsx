import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Avatar } from '@/components-next';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectUser } from '@/store/auth/authSelectors';
import { setFilters } from '@/store/conversation/conversationFilterSlice';
import { conversationActions } from '@/store/conversation/conversationActions';
import { useTailwind } from '@/theme/useTailwind';
import { useTabBarHeight } from '@/utils';
import { formatRelativeTime, formatTimeToShortForm } from '@/utils/dateTimeUtils';
import type { Conversation, ConversationListMeta } from '@/types';
import i18n from '@/i18n';
import { useInternalChatUnread } from '@/screens/internal-chat/useInternalChatUnread';

import {
  HomeDeal,
  fetchMyOpenConversations,
  fetchRecentDeals,
  fetchUnreadNotificationCount,
} from './homeService';

// ChatClean (CCV2-117): the home tab — a greeting, shortcuts with live counts, and the latest
// deals and conversations of the agent.

const BRAND_GREEN = '#237A3E';
const BRAND_TINT = '#E6F2E8';
const MORNING_END = 12;
const AFTERNOON_END = 18;

type IconName = 'chat' | 'inbox' | 'team' | 'bell' | 'tasks' | 'internal';

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  chat: (
    <Path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
  ),
  inbox: (
    <>
      <Path d="M3 13h5l1.5 3h5L16 13h5" />
      <Path d="M5.5 5h13L21 13v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5L5.5 5Z" />
    </>
  ),
  team: (
    <>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5" />
      <Path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.5.8 2.5 2.6 3 5.2" />
    </>
  ),
  tasks: (
    <>
      <Path d="M8 3v3M16 3v3M4 9h16" />
      <Path d="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
      <Path d="m9 14.5 2 2 4-4" />
    </>
  ),
  internal: (
    <>
      <Path d="M4 4h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
      <Path d="M16 8h4a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1v3l-4-3h-4a1 1 0 0 1-1-1v-1" />
    </>
  ),
  bell: (
    <>
      <Path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
      <Path d="M10 20a2 2 0 0 0 4 0" />
    </>
  ),
};

const Icon = ({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round">
    {ICON_PATHS[name]}
  </Svg>
);

const greetingKey = () => {
  const hour = new Date().getHours();
  if (hour < MORNING_END) return 'CHATCLEAN.HOME.GOOD_MORNING';
  if (hour < AFTERNOON_END) return 'CHATCLEAN.HOME.GOOD_AFTERNOON';
  return 'CHATCLEAN.HOME.GOOD_EVENING';
};

const formatMoney = (value: number) =>
  new Intl.NumberFormat(i18n.locale?.startsWith('pt') ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);

const shortTime = (timestamp: number) => formatTimeToShortForm(formatRelativeTime(timestamp));

export const HomeScreen = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const user = useAppSelector(selectUser);
  const tabBarHeight = useTabBarHeight();

  const [meta, setMeta] = useState<ConversationListMeta | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [deals, setDeals] = useState<HomeDeal[] | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [conversationResult, dealResult, unread] = await Promise.allSettled([
      fetchMyOpenConversations(),
      fetchRecentDeals(),
      fetchUnreadNotificationCount(),
    ]);
    if (conversationResult.status === 'fulfilled') {
      setMeta(conversationResult.value.meta);
      setConversations(conversationResult.value.conversations);
    }
    if (dealResult.status === 'fulfilled') setDeals(dealResult.value);
    if (unread.status === 'fulfilled') setUnreadCount(unread.value);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openConversationList = (assigneeType: 'me' | 'unassigned' | 'all') => {
    dispatch(setFilters({ key: 'assignee_type', value: assigneeType }));
    dispatch(setFilters({ key: 'status', value: 'open' }));
    navigation.navigate('Conversations');
  };

  const openConversation = async (conversationId: number) => {
    await dispatch(conversationActions.fetchConversation(conversationId));
    navigation.dispatch(
      StackActions.push('ChatScreen', { conversationId, isConversationOpenedExternally: false }),
    );
  };

  const isDark = tailwind.isDark;
  const pageBackground = isDark ? 'bg-gray-50' : 'bg-[#F2F6F2]';
  const cardBackground = isDark ? 'bg-gray-100' : 'bg-white';
  const iconTint = isDark ? tailwind.color('bg-gray-200') : BRAND_TINT;
  const iconInk = isDark ? tailwind.color('text-blue-900') : BRAND_GREEN;
  const firstName = (user?.available_name || user?.name || '').split(' ')[0];

  const internalUnread = useInternalChatUnread();
  const shortcuts: { icon: IconName; title: string; caption: string; onPress: () => void }[] = [
    {
      icon: 'chat',
      title: i18n.t('CHATCLEAN.HOME.MINE'),
      caption: i18n.t('CHATCLEAN.HOME.OPEN_COUNT', { count: meta?.mineCount ?? 0 }),
      onPress: () => openConversationList('me'),
    },
    {
      icon: 'inbox',
      title: i18n.t('CHATCLEAN.HOME.UNASSIGNED'),
      caption: i18n.t('CHATCLEAN.HOME.WAITING_COUNT', { count: meta?.unassignedCount ?? 0 }),
      onPress: () => openConversationList('unassigned'),
    },
    {
      icon: 'team',
      title: i18n.t('CHATCLEAN.HOME.ALL'),
      caption: i18n.t('CHATCLEAN.HOME.OPEN_COUNT', { count: meta?.allCount ?? 0 }),
      onPress: () => openConversationList('all'),
    },
    {
      icon: 'bell',
      title: i18n.t('FOOTER.NOTIFICATION'),
      caption: i18n.t('CHATCLEAN.HOME.UNREAD_COUNT', { count: unreadCount }),
      onPress: () => navigation.navigate('Inbox'),
    },
    {
      icon: 'tasks',
      title: i18n.t('CHATCLEAN.TASKS.TITLE'),
      caption: i18n.t('CHATCLEAN.HOME.TASKS_CAPTION'),
      onPress: () => navigation.dispatch(StackActions.push('Tasks')),
    },
    {
      icon: 'internal',
      title: i18n.t('CHATCLEAN.INTERNAL_CHAT.TAB'),
      caption: i18n.t('CHATCLEAN.HOME.UNREAD_COUNT', { count: internalUnread ?? 0 }),
      onPress: () => navigation.dispatch(StackActions.push('InternalChats')),
    },
  ];

  const SectionTitle = ({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) => (
    <View style={tailwind.style('flex-row items-center justify-between mt-6 mb-3 px-5')}>
      <Text style={tailwind.style('text-[17px] font-inter-580-24 text-gray-950')}>{title}</Text>
      {onSeeAll && (
        <Pressable onPress={onSeeAll} hitSlop={8}>
          <Text style={[tailwind.style('text-[14px] font-inter-medium-24'), { color: iconInk }]}>
            {i18n.t('CHATCLEAN.HOME.SEE_ALL')}
          </Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={tailwind.style('flex-1', pageBackground)}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={tailwind.style('flex-row items-center justify-between px-5 pt-3 pb-5')}>
          <View style={tailwind.style('flex-1')}>
            <Text style={tailwind.style('text-[14px] font-inter-normal-20 text-gray-700')}>
              {i18n.t(greetingKey())}
            </Text>
            <Text
              numberOfLines={1}
              style={tailwind.style('text-[28px] font-inter-580-24 text-gray-950')}>
              {firstName}
            </Text>
          </View>
          <View style={tailwind.style('flex-row items-center gap-3')}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('FOOTER.NOTIFICATION')}
              onPress={() => navigation.navigate('Inbox')}
              style={tailwind.style(
                'h-11 w-11 rounded-full items-center justify-center',
                cardBackground,
              )}>
              <Icon name="bell" color={tailwind.color('text-gray-950') as string} />
              {unreadCount > 0 && (
                <View
                  style={tailwind.style(
                    'absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-ruby-800 items-center justify-center',
                  )}>
                  <Text style={tailwind.style('text-[10px] font-inter-580-24 text-white')}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('FOOTER.SETTINGS')}
              onPress={() => navigation.navigate('Settings')}>
              <Avatar
                size="2xl"
                src={{ uri: user?.thumbnail || '' }}
                name={user?.available_name || user?.name || ''}
              />
            </Pressable>
          </View>
        </View>

        <View style={tailwind.style('flex-row flex-wrap px-4 gap-3')}>
          {shortcuts.map(shortcut => (
            <Pressable
              key={shortcut.title}
              onPress={shortcut.onPress}
              style={[tailwind.style('gap-3 p-4 rounded-3xl', cardBackground), { width: '47.8%' }]}>
              <View
                style={[
                  tailwind.style('h-10 w-10 rounded-2xl items-center justify-center'),
                  { backgroundColor: iconTint },
                ]}>
                <Icon name={shortcut.icon} color={iconInk as string} />
              </View>
              <View>
                <Text
                  numberOfLines={1}
                  style={tailwind.style('text-[15px] font-inter-580-24 text-gray-950')}>
                  {shortcut.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={tailwind.style('text-[13px] font-inter-normal-20 text-gray-700')}>
                  {shortcut.caption}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        {deals !== null && (
          <>
            <SectionTitle
              title={i18n.t('CHATCLEAN.HOME.RECENT_DEALS')}
              onSeeAll={() => navigation.navigate('Pipeline')}
            />
            <View style={tailwind.style('mx-4 rounded-3xl overflow-hidden', cardBackground)}>
              {deals.length === 0 ? (
                <Text style={tailwind.style('p-5 text-[14px] text-gray-700')}>
                  {i18n.t('CHATCLEAN.HOME.NO_DEALS')}
                </Text>
              ) : (
                deals.map((deal, index) => (
                  <Pressable
                    key={deal.id}
                    onPress={() =>
                      navigation.dispatch(StackActions.push('DealDetail', { dealId: deal.id }))
                    }
                    style={tailwind.style(
                      'flex-row items-center gap-3 px-4 py-3.5',
                      index > 0 ? 'border-t border-gray-100' : '',
                    )}>
                    <Avatar
                      size="xl"
                      name={deal.contact?.name || deal.display_name}
                      src={{ uri: '' }}
                    />
                    <View style={tailwind.style('flex-1 gap-1')}>
                      <Text
                        numberOfLines={1}
                        style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                        {deal.contact?.name || deal.display_name}
                      </Text>
                      <View style={tailwind.style('flex-row items-center gap-1.5')}>
                        <View
                          style={[
                            tailwind.style('px-1.5 py-0.5 rounded-md'),
                            { backgroundColor: `${deal.stage_color}26` },
                          ]}>
                          <Text
                            numberOfLines={1}
                            style={[
                              tailwind.style('text-[10px] font-inter-580-24 uppercase'),
                              { color: deal.stage_color },
                            ]}>
                            {deal.stage_name}
                          </Text>
                        </View>
                        <Text style={tailwind.style('text-[12px] text-gray-700')}>
                          · {shortTime(deal.created_at)}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[
                        tailwind.style('text-[15px] font-inter-580-24'),
                        {
                          color:
                            deal.status === 'won'
                              ? BRAND_GREEN
                              : (tailwind.color('text-gray-950') as string),
                        },
                      ]}>
                      {formatMoney(deal.value)}
                    </Text>
                  </Pressable>
                ))
              )}
            </View>
          </>
        )}

        <SectionTitle
          title={i18n.t('CHATCLEAN.HOME.RECENT_CONVERSATIONS')}
          onSeeAll={() => openConversationList('me')}
        />
        <View style={tailwind.style('mx-4 rounded-3xl overflow-hidden', cardBackground)}>
          {conversations.length === 0 ? (
            <Text style={tailwind.style('p-5 text-[14px] text-gray-700')}>
              {i18n.t('CHATCLEAN.HOME.NO_CONVERSATIONS')}
            </Text>
          ) : (
            conversations.map((conversation, index) => {
              const sender = conversation.meta.sender;
              return (
                <Pressable
                  key={conversation.id}
                  onPress={() => openConversation(conversation.id)}
                  style={tailwind.style(
                    'flex-row items-center gap-3 px-4 py-3.5',
                    index > 0 ? 'border-t border-gray-100' : '',
                  )}>
                  <Avatar
                    size="xl"
                    src={{ uri: sender.thumbnail || '' }}
                    name={sender.name || ''}
                    channel={conversation.meta.channel}
                  />
                  <View style={tailwind.style('flex-1 gap-0.5')}>
                    <Text
                      numberOfLines={1}
                      style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                      {sender.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={tailwind.style('text-[13px] font-inter-normal-20 text-gray-700')}>
                      {conversation.lastNonActivityMessage?.content || ''}
                    </Text>
                  </View>
                  <View style={tailwind.style('items-end gap-1')}>
                    <Text style={tailwind.style('text-[12px] text-gray-700')}>
                      {shortTime(conversation.timestamp)}
                    </Text>
                    {conversation.unreadCount > 0 && (
                      <View
                        style={[
                          tailwind.style(
                            'min-w-[20px] h-5 px-1.5 rounded-full items-center justify-center',
                          ),
                          { backgroundColor: BRAND_GREEN },
                        ]}>
                        <Text style={tailwind.style('text-[11px] font-inter-580-24 text-white')}>
                          {conversation.unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;
