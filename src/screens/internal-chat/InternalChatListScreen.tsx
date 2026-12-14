import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

import { Avatar, Icon } from '@/components-next';
import { AddIcon } from '@/svg-icons';
import { useAppSelector } from '@/hooks';
import { selectUserId } from '@/store/auth/authSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { INTERNAL_CHAT_MESSAGE, onChatcleanEvent } from '@/utils/chatcleanEvents';
import i18n from '@/i18n';

import { InternalChatTabs } from './InternalChatTabs';
import { fetchInternalChats, type InternalChat } from './internalChatService';

// ChatClean (CCV2-122): the agent's internal chats, newest first, with Todos / Não lidos / Grupos.

const BRAND_GREEN = '#237A3E';
const FILTERS = ['all', 'unread', 'groups'] as const;
type Filter = (typeof FILTERS)[number];

const shortTime = (seconds: number | null) => {
  if (!seconds) return '';
  const date = new Date(seconds * 1000);
  const today = new Date().toDateString() === date.toDateString();
  return today
    ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

export const InternalChatListScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const userId = useAppSelector(selectUserId);
  const [chats, setChats] = useState<InternalChat[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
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

  const visible = useMemo(
    () =>
      (chats ?? []).filter(chat =>
        filter === 'unread'
          ? chat.unread_count > 0
          : filter === 'groups'
            ? chat.chat_type === 'group'
            : true,
      ),
    [chats, filter],
  );
  const unread = (chats ?? []).reduce((sum, chat) => sum + chat.unread_count, 0);

  const openChat = (chat: InternalChat) =>
    navigation.dispatch(
      StackActions.push('InternalChatRoom', {
        chatId: chat.id,
        title: chat.name,
        isGroup: chat.chat_type === 'group',
      }),
    );

  const renderChat = ({ item: chat }: { item: InternalChat }) => {
    const preview = chat.last_message
      ? `${chat.last_message.sender_id === userId ? `${i18n.t('CHATCLEAN.INTERNAL_CHAT.YOU')}: ` : ''}${chat.last_message.content}`
      : i18n.t('CHATCLEAN.INTERNAL_CHAT.NO_MESSAGES');
    return (
      <Pressable
        onPress={() => openChat(chat)}
        style={tailwind.style(
          'mx-4 mb-2.5 p-3.5 rounded-2xl bg-white flex-row items-center gap-3',
        )}>
        <Avatar size="2xl" name={chat.name ?? ''} src={{ uri: chat.thumbnail ?? '' }} />
        <View style={tailwind.style('flex-1 gap-1')}>
          <View style={tailwind.style('flex-row items-center gap-2')}>
            <Text
              numberOfLines={1}
              style={tailwind.style('flex-1 text-[15px] font-inter-580-24 text-gray-950')}>
              {chat.name}
            </Text>
            <Text style={tailwind.style('text-[12px] text-gray-700')}>
              {shortTime(chat.last_message_at)}
            </Text>
          </View>
          <View style={tailwind.style('flex-row items-center gap-2')}>
            {chat.chat_type === 'group' && (
              <Text style={tailwind.style('text-[11px] font-inter-580-24 text-blue-900')}>
                {i18n.t('CHATCLEAN.INTERNAL_CHAT.GROUP_BADGE')}
              </Text>
            )}
            <Text numberOfLines={1} style={tailwind.style('flex-1 text-[14px] text-gray-700')}>
              {preview}
            </Text>
            {chat.unread_count > 0 && (
              <View
                style={[
                  tailwind.style(
                    'min-w-[20px] h-5 px-1.5 rounded-full items-center justify-center',
                  ),
                  { backgroundColor: BRAND_GREEN },
                ]}>
                <Text style={tailwind.style('text-[11px] font-inter-580-24 text-white')}>
                  {chat.unread_count}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={tailwind.style('flex-1', tailwind.isDark ? 'bg-gray-50' : 'bg-[#F2F6F2]')}>
      <View style={tailwind.style('px-4 pt-2 pb-3 gap-3')}>
        <View style={tailwind.style('flex-row items-center justify-between')}>
          <InternalChatTabs
            active="internal"
            unread={unread}
            onSelect={() => navigation.dispatch(StackActions.pop())}
          />
          {!unavailable && (
            <Pressable
              onPress={() => navigation.dispatch(StackActions.push('NewInternalChat'))}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CHATCLEAN.INTERNAL_CHAT.NEW')}
              style={[
                tailwind.style('h-8 w-8 rounded-full items-center justify-center'),
                { backgroundColor: BRAND_GREEN },
              ]}>
              <Icon icon={<AddIcon stroke="#FFFFFF" />} size={18} />
            </Pressable>
          )}
        </View>
        {!unavailable && (
          <View style={tailwind.style('flex-row rounded-2xl p-1 gap-1 bg-gray-100')}>
            {FILTERS.map(item => (
              <Pressable
                key={item}
                onPress={() => setFilter(item)}
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === item }}
                style={tailwind.style(
                  'flex-1 h-9 rounded-xl items-center justify-center',
                  filter === item ? 'bg-white shadow-sm' : '',
                )}>
                <Text style={tailwind.style('text-cxs font-inter-580-24 text-gray-950')}>
                  {i18n.t(`CHATCLEAN.INTERNAL_CHAT.FILTER_${item.toUpperCase()}`)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {unavailable ? (
        <Text style={tailwind.style('px-8 mt-10 text-center text-[15px] text-gray-700')}>
          {i18n.t('CHATCLEAN.INTERNAL_CHAT.UNAVAILABLE')}
        </Text>
      ) : chats === null ? (
        <ActivityIndicator style={tailwind.style('mt-10')} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={chat => String(chat.id)}
          renderItem={renderChat}
          contentContainerStyle={tailwind.style('pb-32')}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={async () => {
                setIsRefreshing(true);
                await load();
                setIsRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <Text style={tailwind.style('px-8 mt-10 text-center text-[15px] text-gray-700')}>
              {i18n.t('CHATCLEAN.INTERNAL_CHAT.EMPTY')}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default InternalChatListScreen;
