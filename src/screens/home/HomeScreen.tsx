import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';

import { BrandIcon, PressableScale, type BrandIconName } from '@/components-next/brand';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectUser } from '@/store/auth/authSelectors';
import { setFilters } from '@/store/conversation/conversationFilterSlice';
import { brandType, useBrandColors } from '@/theme/brand';
import { useAppAppearance } from '@/theme/appearance';
import { useTabBarHeight } from '@/utils';
import { formatRelativeTime, formatTimeToShortForm } from '@/utils/dateTimeUtils';
import type { ConversationListMeta } from '@/types';
import type { Deal } from '@/screens/pipeline/pipelineTypes';
import i18n from '@/i18n';
import { useInternalChatUnread } from '@/screens/internal-chat/useInternalChatUnread';

import { QueueRing, Sparkline, StageBars, useCountUp } from './components/HomeCharts';
import {
  HomePeriod,
  PipelineSnapshot,
  ServiceSummary,
  fetchContactCount,
  fetchConversationMeta,
  fetchPipelineSnapshot,
  fetchServiceSummary,
  fetchUnreadNotificationCount,
} from './homeService';

// ChatClean (CCV2-117): the home tab of the Figma layout — greeting, the service summary of the
// period with its sparkline, the queue ring, the pipeline bars, shortcuts and the latest deals.

const MORNING_END = 12;
const AFTERNOON_END = 18;
const PERIODS: { id: HomePeriod; label: string }[] = [
  { id: 'today', label: 'CHATCLEAN.HOME.PERIOD_TODAY' },
  { id: '7d', label: 'CHATCLEAN.HOME.PERIOD_7D' },
  { id: '30d', label: 'CHATCLEAN.HOME.PERIOD_30D' },
];
const ENTER_STAGGER = 60;
const ENTER_DURATION = 380;
const THOUSAND = 1000;
const MILLION = 1000000;
const LOGO_RATIO = 5.3;
const lightLogo = require('@/assets/images/logo-wordmark.png');
const darkLogo = require('@/assets/images/logo-wordmark-light.png');

const greetingKey = () => {
  const hour = new Date().getHours();
  if (hour < MORNING_END) return 'CHATCLEAN.HOME.GOOD_MORNING';
  if (hour < AFTERNOON_END) return 'CHATCLEAN.HOME.GOOD_AFTERNOON';
  return 'CHATCLEAN.HOME.GOOD_EVENING';
};

const numberLocale = () => (i18n.locale?.startsWith('pt') ? 'pt-BR' : 'en-US');

const formatMoney = (value: number) =>
  new Intl.NumberFormat(numberLocale(), {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);

const formatCompactMoney = (value: number) => {
  if (value >= MILLION) return `R$ ${(value / MILLION).toFixed(1).replace('.0', '')}mi`;
  if (value >= THOUSAND) return `R$ ${Math.round(value / THOUSAND)}k`;
  return formatMoney(value);
};

const formatDuration = (seconds: number) => {
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  return `${minutes}m ${String(total % 60).padStart(2, '0')}s`;
};

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

const shortTime = (timestamp: number) => formatTimeToShortForm(formatRelativeTime(timestamp));

const Enter = ({ index, children }: { index: number; children: React.ReactNode }) => (
  <Animated.View entering={FadeInDown.delay(index * ENTER_STAGGER).duration(ENTER_DURATION)}>
    {children}
  </Animated.View>
);

export const HomeScreen = () => {
  const colors = useBrandColors();
  const dark = useAppAppearance() === 'dark';
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const user = useAppSelector(selectUser);
  const tabBarHeight = useTabBarHeight();
  const internalUnread = useInternalChatUnread();

  const [period, setPeriod] = useState<HomePeriod>('today');
  const [summary, setSummary] = useState<ServiceSummary | null>(null);
  const [meta, setMeta] = useState<ConversationListMeta | null>(null);
  const [pipeline, setPipeline] = useState<PipelineSnapshot | null>(null);
  const [contactCount, setContactCount] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  // Bumped on every visit so the cards and charts play their entrance again.
  const [playKey, setPlayKey] = useState(0);

  const load = useCallback(async () => {
    const [metaResult, pipelineResult, contactResult, unreadResult] = await Promise.allSettled([
      fetchConversationMeta(),
      fetchPipelineSnapshot(),
      fetchContactCount(),
      fetchUnreadNotificationCount(),
    ]);
    if (metaResult.status === 'fulfilled') setMeta(metaResult.value);
    if (pipelineResult.status === 'fulfilled') setPipeline(pipelineResult.value);
    if (contactResult.status === 'fulfilled') setContactCount(contactResult.value);
    if (unreadResult.status === 'fulfilled') setUnreadCount(unreadResult.value);
  }, []);

  useEffect(() => {
    let active = true;
    fetchServiceSummary(period).then(result => {
      if (active) setSummary(result);
    });
    return () => {
      active = false;
    };
  }, [period, playKey]);

  useFocusEffect(
    useCallback(() => {
      setPlayKey(key => key + 1);
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setPlayKey(key => key + 1);
    setRefreshing(false);
  };

  const openConversationList = (assigneeType: 'me' | 'unassigned' | 'all') => {
    dispatch(setFilters({ key: 'assignee_type', value: assigneeType }));
    dispatch(setFilters({ key: 'status', value: 'open' }));
    navigation.navigate('Conversations');
  };
  const push = (route: string) => navigation.dispatch(StackActions.push(route));
  const openDeal = (deal: Deal) =>
    navigation.dispatch(StackActions.push('DealDetail', { dealId: deal.id }));

  const name = user?.available_name || user?.name || '';
  const avatarUrl = user?.avatar_url || user?.thumbnail;
  const firstName = name.split(' ')[0];
  const statusColor =
    user?.availability_status === 'busy'
      ? colors.busy
      : user?.availability_status === 'offline'
        ? colors.offline
        : colors.primary;

  const conversations = summary?.conversations ?? meta?.mineCount ?? 0;
  const conversationsShown = useCountUp(conversations, playKey);
  const delta =
    summary && summary.previousConversations > 0
      ? Math.round(
          ((summary.conversations - summary.previousConversations) /
            summary.previousConversations) *
            100,
        )
      : null;
  const allOpen = meta?.allCount ?? 0;
  const unassigned = meta?.unassignedCount ?? 0;
  const allOpenShown = useCountUp(allOpen, playKey);
  const assignedShare = allOpen ? (allOpen - unassigned) / allOpen : 0;

  const cardStyle = {
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: 16,
  };

  const shortcuts: {
    icon: BrandIconName;
    label: string;
    highlighted?: boolean;
    onPress: () => void;
  }[] = [
    {
      icon: 'queueChip',
      label: `${i18n.t('CHATCLEAN.HOME.UNASSIGNED_CHIP')} ${unassigned}`,
      highlighted: true,
      onPress: () => openConversationList('unassigned'),
    },
    {
      icon: 'contacts',
      label:
        contactCount === null
          ? i18n.t('CHATCLEAN.HOME.CONTACTS')
          : `${i18n.t('CHATCLEAN.HOME.CONTACTS')} ${contactCount}`,
      onPress: () => push('Contacts'),
    },
    {
      icon: 'internalChat',
      label: internalUnread
        ? `${i18n.t('CHATCLEAN.INTERNAL_CHAT.TAB')} ${internalUnread}`
        : i18n.t('CHATCLEAN.INTERNAL_CHAT.TAB'),
      onPress: () => push('InternalChats'),
    },
    {
      icon: 'calendar',
      label: i18n.t('CHATCLEAN.TASKS.TITLE'),
      onPress: () => push('Tasks'),
    },
  ];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingTop: 4, paddingBottom: 12 }}>
        <View
          style={{
            height: 40,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <Image
            source={dark ? darkLogo : lightLogo}
            accessibilityLabel="ChatClean"
            style={{ height: 30, width: 30 * LOGO_RATIO }}
            resizeMode="contain"
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                unreadCount
                  ? `${i18n.t('CHATCLEAN.HOME.NOTIFICATIONS')}, ${unreadCount}`
                  : i18n.t('CHATCLEAN.HOME.NOTIFICATIONS')
              }
              onPress={() => push('Notifications')}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? colors.outlineStrong : colors.surfaceContainer,
              })}>
              <BrandIcon
                name="bell"
                size={36}
                color={colors.onSurfaceVariant}
                background="transparent"
              />
              {unreadCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 9,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.primary,
                    borderWidth: 1.5,
                    borderColor: colors.surfaceContainer,
                  }}
                />
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CHATCLEAN.HOME.PROFILE', { name })}
              onPress={() => navigation.navigate('Settings')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.primaryContainer,
              }}>
              {/* Same picture as Configurações: the account avatar (thumbnail comes empty). */}
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={{ width: 40, height: 40, borderRadius: 20 }}
                />
              ) : (
                <Text style={[brandType.label14, { color: colors.primary }]}>{initials(name)}</Text>
              )}
              <View
                style={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: statusColor,
                  borderWidth: 2,
                  borderColor: colors.background,
                }}
              />
            </Pressable>
          </View>
        </View>
        <View style={{ paddingTop: 10, paddingHorizontal: 16 }}>
          <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
            {i18n.t(greetingKey())}
          </Text>
          <Text numberOfLines={1} style={[brandType.title24, { color: colors.onSurface }]}>
            {firstName}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingTop: 4, paddingBottom: tabBarHeight + 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }>
        <View key={playKey}>
          <Enter index={0}>
            <View style={[cardStyle, { marginHorizontal: 16, padding: 16, gap: 16 }]}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <BrandIcon
                    name="attendance"
                    size={32}
                    color={colors.primary}
                    background={colors.primaryContainer}
                  />
                  <Text style={[brandType.label14, { color: colors.onSurface }]}>
                    {i18n.t('CHATCLEAN.HOME.SERVICE_TITLE')}
                  </Text>
                </View>
                {summary ? (
                  <View
                    accessibilityRole="radiogroup"
                    style={{
                      flexDirection: 'row',
                      gap: 4,
                      padding: 4,
                      borderRadius: 999,
                      backgroundColor: colors.surfaceLow,
                    }}>
                    {PERIODS.map(option => {
                      const selected = option.id === period;
                      return (
                        <Pressable
                          key={option.id}
                          accessibilityRole="radio"
                          accessibilityState={{ selected }}
                          onPress={() => setPeriod(option.id)}
                          style={{
                            paddingVertical: 4,
                            paddingHorizontal: 10,
                            borderRadius: 999,
                            backgroundColor: selected ? colors.primaryContainer : 'transparent',
                          }}>
                          <Text
                            style={[
                              brandType.label11,
                              { color: selected ? colors.primary : colors.onSurfaceVariant },
                            ]}>
                            {i18n.t(option.label)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <View style={{ gap: 4, flexShrink: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={[brandType.title28, { color: colors.onSurface }]}>
                      {conversationsShown}
                    </Text>
                    {delta !== null ? (
                      <View
                        style={{
                          paddingVertical: 2,
                          paddingHorizontal: 8,
                          borderRadius: 999,
                          backgroundColor:
                            delta >= 0 ? colors.primaryContainer : colors.errorContainer,
                        }}>
                        <Text
                          style={[
                            brandType.label11,
                            { color: delta >= 0 ? colors.primary : colors.onErrorContainer },
                          ]}>
                          {delta >= 0 ? `+${delta}%` : `${delta}%`}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                    {summary
                      ? i18n.t('CHATCLEAN.HOME.AVG_TIME', {
                          time: formatDuration(summary.avgFirstResponseSeconds),
                        })
                      : i18n.t('CHATCLEAN.HOME.OPEN_WITH_YOU')}
                  </Text>
                </View>
                {summary ? <Sparkline series={summary.series} playKey={playKey} /> : null}
              </View>
            </View>
          </Enter>

          <View style={{ flexDirection: 'row', gap: 12, paddingTop: 12, paddingHorizontal: 16 }}>
            <View style={{ flex: 1 }}>
              <Enter index={1}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('CHATCLEAN.HOME.QUEUE')}
                  onPress={() => openConversationList('all')}
                  style={[cardStyle, { padding: 16, gap: 2 }]}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}>
                    <Text style={[brandType.label14, { color: colors.onSurface }]}>
                      {i18n.t('CHATCLEAN.HOME.QUEUE')}
                    </Text>
                    <BrandIcon name="queue" size={18} color={colors.primary} />
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingVertical: 12,
                    }}>
                    <QueueRing share={assignedShare} playKey={playKey} />
                    <View>
                      <Text style={[brandType.label16, { color: colors.onSurface }]}>
                        {allOpenShown}
                      </Text>
                      <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                        {i18n.t('CHATCLEAN.HOME.OPEN_LABEL')}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openConversationList('unassigned')}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTopWidth: 1,
                      borderTopColor: colors.outline,
                    }}>
                    <Text style={[brandType.label11, { color: colors.primary }]}>
                      {i18n.t('CHATCLEAN.HOME.UNASSIGNED_COUNT', { count: unassigned })}
                    </Text>
                    <BrandIcon name="arrowForward" size={16} color={colors.primary} />
                  </Pressable>
                </PressableScale>
              </Enter>
            </View>

            {pipeline ? (
              <View style={{ flex: 1 }}>
                <Enter index={2}>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={i18n.t('CHATCLEAN.TABS.PIPELINE')}
                    onPress={() => navigation.navigate('Pipeline')}
                    style={[cardStyle, { padding: 16, justifyContent: 'space-between' }]}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}>
                      <Text style={[brandType.label14, { color: colors.onSurface }]}>
                        {i18n.t('CHATCLEAN.TABS.PIPELINE')}
                      </Text>
                      <BrandIcon name="trendingUp" size={18} color={colors.primary} />
                    </View>
                    <View style={{ paddingVertical: 12, justifyContent: 'flex-end', height: 72 }}>
                      <StageBars
                        counts={pipeline.stages.map(item => item.count)}
                        playKey={playKey}
                      />
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: 8,
                        borderTopWidth: 1,
                        borderTopColor: colors.outline,
                      }}>
                      <Text style={[brandType.label14, { color: colors.primary }]}>
                        {formatCompactMoney(pipeline.openValue)}
                      </Text>
                      <Text style={[brandType.label11, { color: colors.onSurfaceVariant }]}>
                        {i18n.t('CHATCLEAN.HOME.DEALS_COUNT', { count: pipeline.openCount })}
                      </Text>
                    </View>
                  </PressableScale>
                </Enter>
              </View>
            ) : null}
          </View>

          <Enter index={3}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 20 }}>
              {shortcuts.map(shortcut => (
                <PressableScale
                  key={shortcut.icon}
                  accessibilityRole="button"
                  onPress={shortcut.onPress}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingVertical: 8,
                    paddingHorizontal: 14,
                    borderRadius: 999,
                    backgroundColor: shortcut.highlighted
                      ? colors.primaryContainer
                      : colors.surfaceContainer,
                  }}>
                  <BrandIcon
                    name={shortcut.icon}
                    size={17}
                    color={shortcut.highlighted ? colors.primary : colors.onSurfaceVariant}
                  />
                  <Text
                    style={[
                      brandType.label12,
                      { color: shortcut.highlighted ? colors.primary : colors.onSurface },
                    ]}>
                    {shortcut.label}
                  </Text>
                </PressableScale>
              ))}
            </ScrollView>
          </Enter>

          {pipeline ? (
            <Enter index={4}>
              <View style={{ paddingTop: 20 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 16,
                    paddingBottom: 8,
                  }}>
                  <Text style={[brandType.title18, { color: colors.onSurface }]}>
                    {i18n.t('CHATCLEAN.HOME.RECENT_DEALS')}
                  </Text>
                  <Pressable hitSlop={8} onPress={() => navigation.navigate('Pipeline')}>
                    <Text style={[brandType.label12, { color: colors.primary }]}>
                      {i18n.t('CHATCLEAN.HOME.SEE_FUNNEL')}
                    </Text>
                  </Pressable>
                </View>
                {pipeline.recentDeals.length === 0 ? (
                  <Text
                    style={[
                      brandType.body14,
                      {
                        color: colors.onSurfaceVariant,
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                      },
                    ]}>
                    {i18n.t('CHATCLEAN.HOME.NO_DEALS')}
                  </Text>
                ) : (
                  pipeline.recentDeals.map((deal, index) => {
                    const won = deal.status === 'won';
                    const lost = deal.status === 'lost';
                    const title = deal.contact?.name || deal.display_name;
                    return (
                      <Pressable
                        key={deal.id}
                        accessibilityRole="button"
                        onPress={() => openDeal(deal)}
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                          paddingVertical: 12,
                          paddingHorizontal: 16,
                          borderTopWidth: index ? 1 : 0,
                          borderTopColor: colors.outlineSoft,
                          backgroundColor: pressed ? colors.pressed : 'transparent',
                        })}>
                        <View
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: index ? colors.primaryContainer : colors.surfaceHigh,
                          }}>
                          <Text
                            style={[
                              brandType.label14,
                              { color: index ? colors.primary : colors.onSurface },
                            ]}>
                            {initials(title)}
                          </Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}>
                            <Text
                              numberOfLines={1}
                              style={[
                                brandType.label16,
                                { color: colors.onSurface, flexShrink: 1 },
                              ]}>
                              {title}
                            </Text>
                            <Text
                              style={[
                                brandType.label14,
                                { color: won ? colors.primary : colors.onSurface },
                              ]}>
                              {formatMoney(Number(deal.value || 0))}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <View
                              style={{
                                paddingVertical: 2,
                                paddingHorizontal: 8,
                                borderRadius: 999,
                                backgroundColor: won
                                  ? colors.primaryContainer
                                  : lost
                                    ? colors.errorContainer
                                    : `${deal.stage_color}33`,
                              }}>
                              <Text
                                numberOfLines={1}
                                style={[
                                  brandType.label11,
                                  {
                                    color: won
                                      ? colors.primary
                                      : lost
                                        ? colors.onErrorContainer
                                        : colors.onSurface,
                                  },
                                ]}>
                                {won
                                  ? i18n.t('CHATCLEAN.HOME.WON')
                                  : lost
                                    ? i18n.t('CHATCLEAN.HOME.LOST')
                                    : deal.stage_name}
                              </Text>
                            </View>
                            <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                              · {shortTime(deal.created_at)}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>
            </Enter>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;
