import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Sheet } from '@/components-next/common/sheet/Sheet';
import { BrandChip, BrandIconButton } from '@/components-next/brand';
import { IOS_DESIGN, useSideTabBarLayout } from '@/utils';
import { InboxFilters } from './InboxFilters';
import { InboxSortMenu, useIsInboxSortChanged } from './InboxSortMenu';
import i18n from '@/i18n';
import { useRefsContext } from '@/context';
import { brandType, useBrandColors } from '@/theme/brand';

export const NOTIFICATION_FILTERS = ['all', 'unread', 'mentions'] as const;
export type NotificationFilter = (typeof NOTIFICATION_FILTERS)[number];

const SORT_BADGE = 8;

type InboxHeaderProps = {
  markAllAsRead: () => void;
  filter: NotificationFilter;
  onChangeFilter: (filter: NotificationFilter) => void;
};

// ChatClean (CCV2-117): Figma header of the stacked Notifications screen: back, Alata title,
// mark all as read and sort, then the filter chips.
export const InboxHeader = ({ markAllAsRead, filter, onChangeFilter }: InboxHeaderProps) => {
  const colors = useBrandColors();
  const navigation = useNavigation();
  const sideTabBar = useSideTabBarLayout();
  const { inboxFiltersSheetRef } = useRefsContext();
  const isSortChanged = useIsInboxSortChanged();

  const sortButton = (
    <View>
      <BrandIconButton
        icon="sort"
        size={40}
        label={i18n.t('CONVERSATION.FILTERS.SORT_BY.TITLE')}
        onPress={IOS_DESIGN ? undefined : () => inboxFiltersSheetRef.current?.present()}
      />
      {isSortChanged ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            width: SORT_BADGE,
            height: SORT_BADGE,
            borderRadius: SORT_BADGE / 2,
            backgroundColor: colors.primary,
          }}
        />
      ) : null}
    </View>
  );

  return (
    <View
      style={{
        paddingTop: sideTabBar?.contentTopPadding ?? 0,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.outlineSoft,
      }}>
      <View
        style={{
          height: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingLeft: 8,
          paddingRight: 16,
        }}>
        <BrandIconButton
          icon="arrowBack"
          size={24}
          color={colors.onSurface}
          label={i18n.t('CHATCLEAN.NOTIFICATIONS.BACK')}
          onPress={() => navigation.goBack()}
        />
        <Text
          numberOfLines={1}
          accessibilityRole="header"
          style={[brandType.title24, { flex: 1, color: colors.onSurface }]}>
          {i18n.t('NOTIFICATION.INBOX')}
        </Text>
        <BrandIconButton
          icon="markAllRead"
          size={40}
          label={i18n.t('NOTIFICATION.MARK_ALL')}
          onPress={markAllAsRead}
        />
        {IOS_DESIGN ? <InboxSortMenu>{sortButton}</InboxSortMenu> : sortButton}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>
        {NOTIFICATION_FILTERS.map(value => (
          <BrandChip
            key={value}
            label={i18n.t(`CHATCLEAN.NOTIFICATIONS.FILTERS.${value.toUpperCase()}`)}
            selected={filter === value}
            onPress={() => onChangeFilter(value)}
          />
        ))}
      </ScrollView>
      {IOS_DESIGN ? null : (
        <Sheet ref={inboxFiltersSheetRef} height={160}>
          <InboxFilters />
        </Sheet>
      )}
    </View>
  );
};
