import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StatusBar, Text, View } from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SplitView } from '@/navigation/split/SplitView';
import { SplitEmptyState } from '@/navigation/split/SplitEmptyState';
import { FlashList, ListRenderItem } from '@shopify/flash-list';

import { InboxListStateProvider } from '@/context';
import type { Notification } from '@/types/Notification';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { notificationActions } from '@/store/notification/notificationAction';
import {
  selectIsAllNotificationsFetched,
  selectIsLoadingNotifications,
  getFilteredNotifications,
} from '@/store/notification/notificationSelectors';
import { InboxHeader, InboxItemContainer, type NotificationFilter } from './components';
import { useInboxListStateContext } from '@/context';
import { resetNotifications } from '@/store/notification/notificationSlice';
import { showToast } from '@/utils/toastUtils';
import { useIsSplitLayout } from '@/utils';
import i18n from '@/i18n';
import { selectSortOrder } from '@/store/notification/notificationFilterSlice';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { NotificationPaneEmptyIcon } from '@/svg-icons';
import { InboxSortTypes } from '@/store/notification/notificationTypes';
import { brandType, useBrandColors } from '@/theme/brand';

// ChatClean (CCV2-117): the chips filter the notifications already loaded from the API.
const matchesFilter = (notification: Notification, filter: NotificationFilter) => {
  if (filter === 'unread') return !notification.readAt;
  if (filter === 'mentions') return notification.notificationType === 'conversation_mention';
  return true;
};

const EMPTY_MESSAGE: Record<NotificationFilter, string> = {
  all: 'NOTIFICATION.EMPTY',
  unread: 'CHATCLEAN.NOTIFICATIONS.EMPTY_UNREAD',
  mentions: 'CHATCLEAN.NOTIFICATIONS.EMPTY_MENTIONS',
};

type InboxListProps = {
  filter: NotificationFilter;
  splitEmpty?: boolean;
};

const InboxList = ({ filter, splitEmpty = false }: InboxListProps) => {
  const colors = useBrandColors();
  const { bottom } = useSafeAreaInsets();
  const [pageNumber, setPageNumber] = useState(1);

  const [isFlashListReady, setFlashListReady] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isNotificationsLoading = useAppSelector(selectIsLoadingNotifications);
  const isAllNotificationsFetched = useAppSelector(selectIsAllNotificationsFetched);
  const sortOrder = useAppSelector(selectSortOrder);
  const accountId = useAppSelector(selectCurrentUserAccountId);

  const allNotifications = useAppSelector(state => getFilteredNotifications(state, sortOrder));
  const notifications = useMemo(
    () => allNotifications.filter(notification => matchesFilter(notification, filter)),
    [allNotifications, filter],
  );

  const previousSortOrder = useRef(sortOrder);

  const dispatch = useAppDispatch();

  useEffect(() => {
    if (previousSortOrder.current !== sortOrder) {
      previousSortOrder.current = sortOrder;
      clearAndFetchNotifications(sortOrder);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortOrder]);

  // eslint-disable-next-line react/display-name
  const ListFooterComponent = React.memo(() => {
    if (isAllNotificationsFetched || !isFlashListReady) return null;
    return (
      <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 32 }}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  });

  // Refetch when the active account changes.
  useEffect(() => {
    clearAndFetchNotifications(sortOrder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  const clearAndFetchNotifications = useCallback(async (sortOrder: InboxSortTypes) => {
    setPageNumber(1);
    await dispatch(resetNotifications());
    fetchNotifications(sortOrder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchNotifications = useCallback(
    async (sortOrder: InboxSortTypes, page: number = 1) => {
      dispatch(notificationActions.fetchNotifications({ page, sort_order: sortOrder }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const onChangePageNumber = () => {
    const nextPageNumber = pageNumber + 1;
    setPageNumber(nextPageNumber);
    fetchNotifications(sortOrder, nextPageNumber);
  };

  const handleOnEndReached = () => {
    const shouldLoadMoreConversations =
      isFlashListReady && !isAllNotificationsFetched && !isNotificationsLoading;
    if (shouldLoadMoreConversations) {
      onChangePageNumber();
    }
  };

  const handleRefresh = useCallback(() => {
    setFlashListReady(false);
    setIsRefreshing(true);
    clearAndFetchNotifications(sortOrder).finally(() => {
      setIsRefreshing(false);
    });
  }, [clearAndFetchNotifications, sortOrder]);

  const { openedRowIndex } = useInboxListStateContext();

  const handleRender: ListRenderItem<Notification> = ({ item, index }) => {
    return (
      <InboxItemContainer
        item={item}
        index={index}
        nextConversationId={notifications[index + 1]?.primaryActor?.id}
        openedRowIndex={openedRowIndex as SharedValue<number | null>}
      />
    );
  };

  const handleScrollBeginDrag = useCallback(() => {
    openedRowIndex.value = -1;
    if (!isFlashListReady) {
      setFlashListReady(true);
    }
  }, [isFlashListReady, openedRowIndex]);

  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      tintColor={colors.primary}
      colors={[colors.primary]}
    />
  );

  if (isNotificationsLoading && notifications.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (notifications.length === 0) {
    return (
      <ScrollView
        refreshControl={refreshControl}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 32,
          paddingBottom: bottom,
        }}>
        {splitEmpty && filter === 'all' ? (
          <SplitEmptyState message={i18n.t('NOTIFICATION.EMPTY')} />
        ) : (
          <Text style={[brandType.body14, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>
            {i18n.t(EMPTY_MESSAGE[filter])}
          </Text>
        )}
      </ScrollView>
    );
  }

  return (
    <FlashList
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
      data={notifications}
      onScrollBeginDrag={handleScrollBeginDrag}
      onEndReached={handleOnEndReached}
      onEndReachedThreshold={0.5}
      ListFooterComponent={ListFooterComponent}
      renderItem={handleRender}
      contentContainerStyle={{ paddingBottom: bottom + 16 }}
    />
  );
};

const InboxScreen = () => {
  const tailwind = useTailwind();
  const colors = useBrandColors();
  const isSplit = useIsSplitLayout();
  const sortOrder = useAppSelector(selectSortOrder);
  const dispatch = useAppDispatch();
  const [filter, setFilter] = useState<NotificationFilter>('all');

  // Memoize the markAllAsRead callback
  const markAllAsRead = useCallback(async () => {
    await dispatch(notificationActions.markAllAsRead());
    showToast({
      message: i18n.t('NOTIFICATION.ALERTS.MARK_ALL_READ'),
    });
  }, [dispatch]);

  return (
    <SplitView
      resetKey={sortOrder}
      emptyIcon={<NotificationPaneEmptyIcon />}
      emptyMessage={i18n.t('NOTIFICATION.SPLIT_VIEW_EMPTY')}>
      <SafeAreaView
        edges={isSplit ? ['top', 'left'] : ['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle={tailwind.isDark ? 'light-content' : 'dark-content'}
        />
        <InboxListStateProvider>
          <InboxHeader markAllAsRead={markAllAsRead} filter={filter} onChangeFilter={setFilter} />
          <InboxList filter={filter} splitEmpty={isSplit} />
        </InboxListStateProvider>
      </SafeAreaView>
    </SplitView>
  );
};

export default InboxScreen;
