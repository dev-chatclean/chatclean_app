import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation } from '@react-navigation/native';

import { Avatar, Icon } from '@/components-next';
import { CloseIcon } from '@/svg-icons';
import { useAppSelector } from '@/hooks';
import { selectUserId } from '@/store/auth/authSelectors';
import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import { createInternalChat, fetchAccountUsers, type ChatUser } from './internalChatService';

// ChatClean (CCV2-122): start a direct chat with one user (the existing one is reused) or a group.

const BRAND_GREEN = '#237A3E';
type Mode = 'direct' | 'group';

export const NewInternalChatScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const userId = useAppSelector(selectUserId);
  const [users, setUsers] = useState<ChatUser[] | null>(null);
  const [mode, setMode] = useState<Mode>('direct');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchAccountUsers()
      .then(list => setUsers(list.filter(user => user.id !== userId)))
      .catch(() => setUsers([]));
  }, [userId]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (users ?? []).filter(user => !term || user.name.toLowerCase().includes(term));
  }, [users, query]);

  const open = async (userIds: number[], chatType: Mode) => {
    setIsSaving(true);
    try {
      const chat = await createInternalChat({
        chatType,
        userIds,
        name: chatType === 'group' ? name.trim() : undefined,
      });
      navigation.dispatch(
        StackActions.replace('InternalChatRoom', {
          chatId: chat.id,
          title: chat.name,
          isGroup: chat.chat_type === 'group',
        }),
      );
    } catch {
      setIsSaving(false);
    }
  };

  const toggle = (id: number) =>
    setSelected(current =>
      current.includes(id) ? current.filter(item => item !== id) : [...current, id],
    );

  const canCreateGroup = mode === 'group' && !!name.trim() && selected.length > 0 && !isSaving;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={() => navigation.dispatch(StackActions.pop())}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t('CHATCLEAN.INTERNAL_CHAT.NEW')}
        </Text>
      </View>

      <View style={tailwind.style('px-4 gap-3 pb-3')}>
        <View style={tailwind.style('flex-row rounded-2xl p-1 gap-1 bg-gray-100')}>
          {(['direct', 'group'] as const).map(item => (
            <Pressable
              key={item}
              onPress={() => setMode(item)}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === item }}
              style={tailwind.style(
                'flex-1 h-9 rounded-xl items-center justify-center',
                mode === item ? 'bg-white shadow-sm' : '',
              )}>
              <Text style={tailwind.style('text-cxs font-inter-580-24 text-gray-950')}>
                {i18n.t(
                  item === 'direct'
                    ? 'CHATCLEAN.INTERNAL_CHAT.DIRECT'
                    : 'CHATCLEAN.INTERNAL_CHAT.GROUP',
                )}
              </Text>
            </Pressable>
          ))}
        </View>
        {mode === 'group' && (
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={80}
            placeholder={i18n.t('CHATCLEAN.INTERNAL_CHAT.GROUP_NAME')}
            placeholderTextColor={tailwind.color('text-gray-700')}
            style={tailwind.style(
              'h-12 px-3.5 rounded-xl border border-gray-300 bg-white text-[16px] text-gray-950',
            )}
          />
        )}
        <TextInput
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          placeholder={i18n.t('CHATCLEAN.INTERNAL_CHAT.SEARCH_USERS')}
          placeholderTextColor={tailwind.color('text-gray-700')}
          style={tailwind.style('h-11 px-3.5 rounded-xl bg-gray-100 text-[15px] text-gray-950')}
        />
      </View>

      {users === null ? (
        <ActivityIndicator style={tailwind.style('mt-6')} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={user => String(user.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={tailwind.style('px-4 pb-6')}
          ListEmptyComponent={
            <Text style={tailwind.style('mt-6 text-center text-[14px] text-gray-700')}>
              {i18n.t('CHATCLEAN.INTERNAL_CHAT.NO_USERS')}
            </Text>
          }
          renderItem={({ item }) => {
            const checked = selected.includes(item.id);
            return (
              <Pressable
                disabled={isSaving}
                onPress={() => (mode === 'direct' ? open([item.id], 'direct') : toggle(item.id))}
                style={tailwind.style(
                  'flex-row items-center gap-3 px-3 py-2.5 mb-2 rounded-xl bg-white',
                )}>
                <Avatar size="xl" name={item.name} src={{ uri: item.thumbnail ?? '' }} />
                <Text
                  numberOfLines={1}
                  style={tailwind.style('flex-1 text-[15px] font-inter-medium-24 text-gray-950')}>
                  {item.name}
                </Text>
                {mode === 'group' && (
                  <View
                    style={[
                      tailwind.style('h-6 w-6 rounded-md border items-center justify-center'),
                      checked
                        ? { backgroundColor: BRAND_GREEN, borderColor: BRAND_GREEN }
                        : tailwind.style('border-gray-400'),
                    ]}>
                    {checked && (
                      <Text style={tailwind.style('text-[13px] font-inter-580-24 text-white')}>
                        ✓
                      </Text>
                    )}
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}

      {mode === 'group' && (
        <View
          style={tailwind.style(
            'px-4 pt-3 border-t border-t-blackA-A3 bg-white',
            `pb-[${Math.max(insets.bottom, 12)}px]`,
          )}>
          <Pressable
            onPress={() => open(selected, 'group')}
            disabled={!canCreateGroup}
            accessibilityRole="button"
            style={[
              tailwind.style('h-12 rounded-2xl items-center justify-center'),
              { backgroundColor: BRAND_GREEN, opacity: canCreateGroup ? 1 : 0.5 },
            ]}>
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
                {i18n.t('CHATCLEAN.INTERNAL_CHAT.CREATE_GROUP', { count: selected.length })}
              </Text>
            )}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
};

export default NewInternalChatScreen;
