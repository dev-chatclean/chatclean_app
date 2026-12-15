import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectFilters, setFilters } from '@/store/conversation/conversationFilterSlice';
import { StackActions, useNavigation } from '@react-navigation/native';

import { Icon } from '@/components-next';
import { AddIcon, FilterIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useHaptic } from '@/utils';
import { countAdvancedFilters } from '@/utils/conversationUtils';
import i18n from '@/i18n';
import { InternalChatTabs } from '@/screens/internal-chat/InternalChatTabs';
import { useInternalChatUnread } from '@/screens/internal-chat/useInternalChatUnread';

// ChatClean (CCV2-119): brand green for the "new conversation" shortcut.
const NEW_CONVERSATION_GREEN = '#237A3E';

// ChatClean (CCV2-117): the two filters agents change most stay on screen, so a pending
// conversation is one tap away instead of hidden behind the filter menu.
const ASSIGNEE_TABS = [
  { value: 'me', label: 'CONVERSATION.MINE', count: 'mineCount' },
  { value: 'unassigned', label: 'CONVERSATION.UN_ASSIGNED', count: 'unassignedCount' },
  { value: 'all', label: 'CONVERSATION.ALL', count: 'allCount' },
] as const;

const STATUS_CHIPS = [
  { value: 'open', label: 'FILTER.OPEN' },
  { value: 'pending', label: 'FILTER.PENDING' },
  { value: 'resolved', label: 'FILTER.RESOLVED' },
] as const;

export const QuickFilters = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const filters = useAppSelector(selectFilters);
  const counts = useAppSelector(state => state.conversations.meta);
  const advancedCount = countAdvancedFilters(filters);
  const hapticSelection = useHaptic();
  const internalUnread = useInternalChatUnread();
  // The dark palette turns the 800/900 steps light, so the selected label flips to dark there.
  const activeText = tailwind.isDark ? 'text-gray-50' : 'text-white';

  const select = (key: 'assignee_type' | 'status', value: string) => {
    if (filters[key] === value) return;
    hapticSelection?.();
    dispatch(setFilters({ key, value }));
  };

  return (
    <View style={tailwind.style('px-4 pb-3 gap-3')}>
      <InternalChatTabs
        active="conversations"
        unread={internalUnread}
        onSelect={() => navigation.dispatch(StackActions.push('InternalChats'))}
      />
      <View style={tailwind.style('flex-row rounded-2xl p-1 gap-1 bg-gray-100')}>
        {ASSIGNEE_TABS.map(tab => {
          const active = filters.assignee_type === tab.value;
          return (
            <Pressable
              key={tab.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => select('assignee_type', tab.value)}
              style={tailwind.style(
                'flex-1 h-9 rounded-xl items-center justify-center',
                active ? 'bg-white shadow-sm' : '',
              )}>
              <Text
                numberOfLines={1}
                style={tailwind.style(
                  'text-cxs',
                  active ? 'font-inter-580-24 text-gray-950' : 'font-inter-medium-24 text-gray-800',
                )}>
                {i18n.t(tab.label)}
                {counts[tab.count] ? ` ${counts[tab.count]}` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={tailwind.style('flex-row gap-2 items-center')}>
        {STATUS_CHIPS.map(chip => {
          const active = filters.status === chip.value;
          const pending = chip.value === 'pending';
          return (
            <Pressable
              key={chip.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => select('status', chip.value)}
              style={tailwind.style(
                'h-8 px-3.5 rounded-full items-center justify-center border',
                active
                  ? pending
                    ? 'bg-amber-800 border-amber-800'
                    : 'bg-blue-900 border-blue-900'
                  : pending
                    ? 'bg-amber-100 border-amber-400'
                    : 'bg-white border-gray-300',
              )}>
              <Text
                style={tailwind.style(
                  'text-cxs font-inter-580-24',
                  active ? activeText : pending ? 'text-amber-900' : 'text-gray-900',
                )}>
                {i18n.t(chip.label)}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => navigation.dispatch(StackActions.push('ConversationFilters'))}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CHATCLEAN.FILTERS.TITLE')}
          style={tailwind.style(
            'ml-auto h-8 px-3 rounded-full flex-row items-center gap-1 border',
            advancedCount ? 'bg-blue-100 border-blue-700' : 'bg-white border-gray-300',
          )}>
          <Icon icon={<FilterIcon stroke={tailwind.color('text-gray-950')} />} size={16} />
          {advancedCount > 0 && (
            <Text style={tailwind.style('text-cxs font-inter-580-24 text-gray-950')}>
              {advancedCount}
            </Text>
          )}
        </Pressable>
        <Pressable
          onPress={() => navigation.dispatch(StackActions.push('NewConversation'))}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CHATCLEAN.NEW_CONVERSATION.TITLE')}
          style={[
            tailwind.style('h-8 w-8 rounded-full items-center justify-center'),
            { backgroundColor: NEW_CONVERSATION_GREEN },
          ]}>
          <Icon icon={<AddIcon stroke="#FFFFFF" />} size={18} />
        </Pressable>
      </View>
    </View>
  );
};
