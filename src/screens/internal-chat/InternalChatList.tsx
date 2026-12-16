import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

import { useAppSelector } from '@/hooks';
import { selectUserId } from '@/store/auth/authSelectors';
import { brandType, useBrandColors } from '@/theme/brand';
import { INTERNAL_CHAT_MESSAGE, onChatcleanEvent } from '@/utils/chatcleanEvents';
import { ConversationAvatar } from '@/screens/conversations/components/conversation-item/ConversationAvatar';
import { UnreadIndicator } from '@/screens/conversations/components/conversation-item/UnreadIndicator';
import i18n from '@/i18n';

import { fetchInternalChats, type InternalChat } from './internalChatService';

export const INTERNAL_CHAT_FILTERS = ['all', 'unread', 'groups'] as const;
export type InternalChatFilter = (typeof INTERNAL_CHAT_FILTERS)[number];

const shortTime = (seconds: number | null) => {
  if (!seconds) return '';
  const date = new Date(seconds * 1000);
  const today = new Date().toDateString() === date.toDateString();
  return today
    ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

type InternalChatListProps = {
  filter: InternalChatFilter;
  query?: string;
  bottomInset?: number;
};

// ChatClean (CCV2-122, CCV2-117): the agent's internal chats in the rows of the Figma list.
export const InternalChatList = ({
  filter,
  query = '',
  bottomInset = 0,
}: InternalChatListProps) => {
  const colors = useBrandColors();
  const navigation = useNavigation();
  const userId = useAppSelector(selectUserId);
  const [chats, setChats] = useState<InternalChat[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { payload } = await fetchInternalChats();
      setChats(payload);
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    const subscription = onChatcleanEvent(INTERNAL_CHAT_MESSAGE, () => load());
    return () => subscription.remove();
  }, [load]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (chats ?? []).filter(
      chat =>
        (filter === 'unread'
          ? chat.unread_count > 0
          : filter === 'groups'
            ? chat.chat_type === 'group'
            : true) &&
        (!term || (chat.name ?? '').toLowerCase().includes(term)),
    );
  }, [chats, filter, query]);

  const openChat = (chat: InternalChat) =>
    navigation.dispatch(
      StackActions.push('InternalChatRoom', {
        chatId: chat.id,
        title: chat.name,
        isGroup: chat.chat_type === 'group',
      }),
    );

  const emptyText = (text: string) => (
    <Text
      style={[
        brandType.body14,
        {
          paddingHorizontal: 32,
          marginTop: 40,
          textAlign: 'center',
          color: colors.onSurfaceVariant,
        },
      ]}>
      {text}
    </Text>
  );

  const renderChat = ({ item: chat, index }: { item: InternalChat; index: number }) => {
    const unread = chat.unread_count > 0;
    const preview = chat.last_message
      ? `${chat.last_message.sender_id === userId ? `${i18n.t('CHATCLEAN.INTERNAL_CHAT.YOU')}: ` : ''}${chat.last_message.content}`
      : i18n.t('CHATCLEAN.INTERNAL_CHAT.NO_MESSAGES');
    return (
      <Pressable
        onPress={() => openChat(chat)}
        style={({ pressed }) => ({
          minHeight: 72,
          paddingVertical: 12,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          backgroundColor: pressed ? colors.surfaceHigh : 'transparent',
          borderTopWidth: index > 0 ? 1 : 0,
          borderTopColor: colors.outlineSoft,
        })}>
        <ConversationAvatar
          name={chat.name ?? ''}
          src={{ uri: chat.thumbnail ?? undefined }}
          highlighted={unread}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text
              numberOfLines={1}
              style={[brandType.label16, { flex: 1, color: colors.onSurface }]}>
              {chat.name}
            </Text>
            <Text
              style={[
                brandType.label12,
                { color: unread ? colors.primary : colors.onSurfaceVariant },
              ]}>
              {shortTime(chat.last_message_at)}
            </Text>
          </View>
          <View style={{ minHeight: 20, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text
              numberOfLines={1}
              style={[
                brandType.body14,
                { flex: 1, color: unread ? colors.onSurface : colors.onSurfaceVariant },
              ]}>
              {preview}
            </Text>
            {unread ? (
              <UnreadIndicator count={chat.unread_count} />
            ) : chat.chat_type === 'group' ? (
              <View
                style={{
                  height: 18,
                  paddingHorizontal: 8,
                  borderRadius: 999,
                  justifyContent: 'center',
                  backgroundColor: colors.surfaceContainer,
                }}>
                <Text style={[brandType.label11, { color: colors.onSurfaceVariant }]}>
                  {i18n.t('CHATCLEAN.INTERNAL_CHAT.GROUP_BADGE')}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  if (unavailable) return emptyText(i18n.t('CHATCLEAN.INTERNAL_CHAT.UNAVAILABLE'));
  if (chats === null) {
    return <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />;
  }

  return (
    <FlatList
      data={visible}
      keyExtractor={chat => String(chat.id)}
      renderItem={renderChat}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: bottomInset }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          tintColor={colors.primary}
          colors={[colors.primary]}
          onRefresh={async () => {
            setIsRefreshing(true);
            await load();
            setIsRefreshing(false);
          }}
        />
      }
      ListEmptyComponent={emptyText(i18n.t('CHATCLEAN.INTERNAL_CHAT.EMPTY'))}
    />
  );
};
