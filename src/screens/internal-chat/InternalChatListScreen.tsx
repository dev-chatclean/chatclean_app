import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation } from '@react-navigation/native';

import { BrandIconButton } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';
import {
  ChipRow,
  FilterChip,
  SearchPill,
} from '@/screens/conversations/components/conversation-filters/ListControls';
import { NewChatFab } from '@/screens/conversations/components/NewChatFab';
import i18n from '@/i18n';

import { InternalChatTabs } from './InternalChatTabs';
import {
  INTERNAL_CHAT_FILTERS,
  InternalChatList,
  type InternalChatFilter,
} from './InternalChatList';
import { useInternalChatUnread } from './useInternalChatUnread';

const FAB_SPACE = 96;

// ChatClean (CCV2-122, CCV2-117): stacked internal chat list (opened from Início and from
// pushes); the Conversas tab shows the same list in place.
export const InternalChatListScreen = () => {
  const colors = useBrandColors();
  const navigation = useNavigation();
  const { bottom } = useSafeAreaInsets();
  const unread = useInternalChatUnread();
  const [filter, setFilter] = useState<InternalChatFilter>('all');
  const [query, setQuery] = useState('');

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          height: 56,
          paddingHorizontal: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        }}>
        <BrandIconButton
          icon="arrowBack"
          label={i18n.t('CHATCLEAN.INTERNAL_CHAT.BACK')}
          color={colors.onSurface}
          onPress={() => navigation.dispatch(StackActions.pop())}
        />
        <Text style={[brandType.title24, { color: colors.onSurface }]}>
          {i18n.t('CONVERSATION.HEADER.TITLE')}
        </Text>
      </View>
      <InternalChatTabs
        active="internal"
        unread={unread}
        onSelect={() => navigation.dispatch(StackActions.pop())}
      />
      <View style={{ paddingTop: 12 }}>
        <SearchPill
          placeholder={i18n.t('CHATCLEAN.CONVERSATIONS.SEARCH')}
          value={query}
          onChangeText={setQuery}
        />
      </View>
      <View>
        <ChipRow>
          {INTERNAL_CHAT_FILTERS.map(item => (
            <FilterChip
              key={item}
              label={i18n.t(`CHATCLEAN.INTERNAL_CHAT.FILTER_${item.toUpperCase()}`)}
              selected={filter === item}
              onPress={() => setFilter(item)}
            />
          ))}
        </ChipRow>
      </View>
      <View style={{ flex: 1 }}>
        <InternalChatList filter={filter} query={query} bottomInset={FAB_SPACE + bottom} />
      </View>
      {unread !== null ? (
        <NewChatFab
          label={i18n.t('CHATCLEAN.INTERNAL_CHAT.NEW')}
          bottom={16 + bottom}
          onPress={() => navigation.dispatch(StackActions.push('NewInternalChat'))}
        />
      ) : null}
    </SafeAreaView>
  );
};

export default InternalChatListScreen;
