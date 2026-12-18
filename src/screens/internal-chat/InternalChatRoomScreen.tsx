import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { useAppSelector } from '@/hooks';
import { selectUserId } from '@/store/auth/authSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { INTERNAL_CHAT_MESSAGE, onChatcleanEvent } from '@/utils/chatcleanEvents';
import i18n from '@/i18n';
import { confirmReport } from '@/screens/moderation/messageReports';

import {
  fetchInternalChatMessages,
  markInternalChatRead,
  sendInternalChatMessage,
  type InternalChatMessage,
} from './internalChatService';

// ChatClean (CCV2-122): one internal chat. New messages arrive over ActionCable and are read at once.

export type InternalChatRoomParams = { chatId: number; title: string | null; isGroup: boolean };

const BRAND_GREEN = '#237A3E';
const PAGE_SIZE = 30;

const time = (seconds: number) =>
  new Date(seconds * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const InternalChatRoomScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const userId = useAppSelector(selectUserId);
  const { chatId, title, isGroup } =
    useRoute<RouteProp<{ InternalChatRoom: InternalChatRoomParams }, 'InternalChatRoom'>>().params;

  const [messages, setMessages] = useState<InternalChatMessage[] | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const loadingOlder = useRef(false);

  const addMessage = useCallback((message: InternalChatMessage) => {
    setMessages(current =>
      current?.some(item => item.id === message.id) ? current : [message, ...(current ?? [])],
    );
  }, []);

  useEffect(() => {
    fetchInternalChatMessages(chatId)
      .then(page => {
        setMessages(page);
        setHasMore(page.length === PAGE_SIZE);
      })
      .catch(() => setMessages([]));
    markInternalChatRead(chatId).catch(() => undefined);
  }, [chatId]);

  useEffect(() => {
    const subscription = onChatcleanEvent<InternalChatMessage>(INTERNAL_CHAT_MESSAGE, message => {
      if (message.internal_chat_id !== chatId) return;
      addMessage(message);
      markInternalChatRead(chatId).catch(() => undefined);
    });
    return () => subscription.remove();
  }, [addMessage, chatId]);

  const loadOlder = async () => {
    const oldest = messages?.[messages.length - 1];
    if (!oldest || !hasMore || loadingOlder.current) return;
    loadingOlder.current = true;
    const page = await fetchInternalChatMessages(chatId, oldest.id).catch(() => []);
    setMessages(current => [...(current ?? []), ...page]);
    setHasMore(page.length === PAGE_SIZE);
    loadingOlder.current = false;
  };

  const send = async () => {
    const content = draft.trim();
    if (!content || isSending) return;
    setIsSending(true);
    try {
      addMessage(await sendInternalChatMessage(chatId, content));
      setDraft('');
    } finally {
      setIsSending(false);
    }
  };

  const renderMessage = ({ item }: { item: InternalChatMessage }) => {
    const mine = item.sender.id === userId;
    return (
      <View style={tailwind.style('px-4 py-1', mine ? 'items-end' : 'items-start')}>
        <Pressable
          disabled={mine}
          onLongPress={() => confirmReport({ chatId }, item.id)}
          accessibilityHint={mine ? undefined : i18n.t('CHATCLEAN.MODERATION.HINT')}
          accessibilityActions={
            mine ? [] : [{ name: 'longpress', label: i18n.t('CHATCLEAN.MODERATION.REPORT') }]
          }
          onAccessibilityAction={() => {
            if (!mine) confirmReport({ chatId }, item.id);
          }}
          style={[
            tailwind.style('max-w-[82%] px-3.5 py-2.5 rounded-2xl gap-0.5'),
            mine ? { backgroundColor: BRAND_GREEN } : tailwind.style('bg-white'),
          ]}>
          {!mine && isGroup && (
            <Text style={tailwind.style('text-[12px] font-inter-580-24 text-blue-900')}>
              {item.sender.name}
            </Text>
          )}
          <Text style={tailwind.style('text-[15px]', mine ? 'text-white' : 'text-gray-950')}>
            {item.content}
          </Text>
          <Text
            style={tailwind.style(
              'self-end text-[11px]',
              mine ? 'text-white opacity-70' : 'text-gray-700',
            )}>
            {time(item.created_at)}
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={tailwind.style('flex-1', tailwind.isDark ? 'bg-gray-50' : 'bg-[#F2F6F2]')}>
      <View
        style={tailwind.style('h-12 flex-row items-center px-2 gap-1 border-b border-gray-200')}>
        <Pressable
          onPress={() => navigation.dispatch(StackActions.pop())}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CHATCLEAN.INTERNAL_CHAT.BACK')}
          style={tailwind.style('h-10 w-10 items-center justify-center')}>
          <Text style={tailwind.style('text-[26px] leading-[28px] text-gray-950')}>‹</Text>
        </Pressable>
        <Text
          numberOfLines={1}
          style={tailwind.style('flex-1 text-[17px] font-inter-580-24 text-gray-950')}>
          {title}
        </Text>
      </View>

      <KeyboardAvoidingView behavior="padding" style={tailwind.style('flex-1')}>
        {messages === null ? (
          <ActivityIndicator style={tailwind.style('mt-10')} />
        ) : (
          <FlatList
            inverted
            data={messages}
            keyExtractor={message => String(message.id)}
            renderItem={renderMessage}
            onEndReached={loadOlder}
            contentContainerStyle={tailwind.style('py-3')}
            ListEmptyComponent={
              <Text
                style={[
                  tailwind.style('px-8 py-10 text-center text-[14px] text-gray-700'),
                  { transform: [{ scaleY: -1 }] },
                ]}>
                {i18n.t('CHATCLEAN.INTERNAL_CHAT.START')}
              </Text>
            }
          />
        )}
        <View
          style={tailwind.style(
            'flex-row items-end gap-2 px-3 pt-2 bg-white border-t border-gray-200',
            `pb-[${Math.max(insets.bottom, 10)}px]`,
          )}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            maxLength={5000}
            placeholder={i18n.t('CHATCLEAN.INTERNAL_CHAT.PLACEHOLDER')}
            placeholderTextColor={tailwind.color('text-gray-700')}
            style={tailwind.style(
              'flex-1 max-h-32 min-h-[42px] px-3.5 py-2.5 rounded-2xl bg-gray-100 text-[15px] text-gray-950',
            )}
          />
          <Pressable
            onPress={send}
            disabled={!draft.trim() || isSending}
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CHATCLEAN.INTERNAL_CHAT.SEND')}
            style={[
              tailwind.style('h-[42px] px-4 rounded-2xl items-center justify-center'),
              { backgroundColor: BRAND_GREEN, opacity: draft.trim() && !isSending ? 1 : 0.5 },
            ]}>
            <Text style={tailwind.style('text-[14px] font-inter-580-24 text-white')}>
              {i18n.t('CHATCLEAN.INTERNAL_CHAT.SEND')}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default InternalChatRoomScreen;
