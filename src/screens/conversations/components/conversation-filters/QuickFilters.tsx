import React from 'react';
import { View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectFilters, setFilters } from '@/store/conversation/conversationFilterSlice';
import { useHaptic } from '@/utils';
import i18n from '@/i18n';
import { InternalChatTabs } from '@/screens/internal-chat/InternalChatTabs';
import {
  INTERNAL_CHAT_FILTERS,
  type InternalChatFilter,
} from '@/screens/internal-chat/InternalChatList';

import { ChipRow, FilterChip, SearchPill } from './ListControls';

export type ConversationListTab = 'conversations' | 'internal';

// ChatClean (CCV2-117): the Figma quick filters map to the real assignee and status filters;
// one chip of each group stays selected because both filters apply together.
const ASSIGNEE_CHIPS = [
  { value: 'all', label: 'CONVERSATION.ALL', count: 'allCount' },
  { value: 'unassigned', label: 'CONVERSATION.UN_ASSIGNED', count: 'unassignedCount' },
  { value: 'me', label: 'CONVERSATION.MINE', count: 'mineCount' },
] as const;

const STATUS_CHIPS = [
  { value: 'open', label: 'FILTER.OPEN' },
  { value: 'pending', label: 'FILTER.PENDING' },
  { value: 'resolved', label: 'FILTER.RESOLVED' },
  { value: 'snoozed', label: 'FILTER.SNOOZED' },
] as const;

type QuickFiltersProps = {
  tab: ConversationListTab;
  onTabChange: (tab: ConversationListTab) => void;
  internalUnread: number | null;
  internalFilter: InternalChatFilter;
  onInternalFilterChange: (filter: InternalChatFilter) => void;
  internalQuery: string;
  onInternalQueryChange: (query: string) => void;
};

export const QuickFilters = ({
  tab,
  onTabChange,
  internalUnread,
  internalFilter,
  onInternalFilterChange,
  internalQuery,
  onInternalQueryChange,
}: QuickFiltersProps) => {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const filters = useAppSelector(selectFilters);
  const counts = useAppSelector(state => state.conversations.meta);
  const hapticSelection = useHaptic();
  const isInternal = tab === 'internal';

  const select = (key: 'assignee_type' | 'status', value: string) => {
    if (filters[key] === value) return;
    hapticSelection?.();
    dispatch(setFilters({ key, value }));
  };

  return (
    <View>
      <InternalChatTabs active={tab} unread={internalUnread} onSelect={onTabChange} />
      <View style={{ paddingTop: 12 }}>
        {isInternal ? (
          <SearchPill
            placeholder={i18n.t('CHATCLEAN.CONVERSATIONS.SEARCH')}
            value={internalQuery}
            onChangeText={onInternalQueryChange}
          />
        ) : (
          <SearchPill
            placeholder={i18n.t('CHATCLEAN.CONVERSATIONS.SEARCH')}
            onPress={() => navigation.dispatch(StackActions.push('SearchScreen'))}
          />
        )}
      </View>
      <ChipRow>
        {isInternal
          ? INTERNAL_CHAT_FILTERS.map(item => (
              <FilterChip
                key={item}
                label={i18n.t(`CHATCLEAN.INTERNAL_CHAT.FILTER_${item.toUpperCase()}`)}
                selected={internalFilter === item}
                onPress={() => onInternalFilterChange(item)}
              />
            ))
          : [
              ...ASSIGNEE_CHIPS.map(chip => (
                <FilterChip
                  key={`assignee-${chip.value}`}
                  label={i18n.t(chip.label)}
                  count={counts[chip.count]}
                  selected={filters.assignee_type === chip.value}
                  onPress={() => select('assignee_type', chip.value)}
                />
              )),
              ...STATUS_CHIPS.map(chip => (
                <FilterChip
                  key={`status-${chip.value}`}
                  label={i18n.t(chip.label)}
                  selected={filters.status === chip.value}
                  onPress={() => select('status', chip.value)}
                />
              )),
            ]}
      </ChipRow>
    </View>
  );
};
