import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

// ChatClean (CCV2-122): "Atendimentos | Chat interno" switch on top of both lists.
export const InternalChatTabs = ({
  active,
  unread,
  onSelect,
}: {
  active: 'conversations' | 'internal';
  unread: number | null;
  onSelect: (tab: 'conversations' | 'internal') => void;
}) => {
  const tailwind = useTailwind();
  const tabs = [
    { key: 'conversations', label: i18n.t('CHATCLEAN.INTERNAL_CHAT.CONVERSATIONS_TAB') },
    { key: 'internal', label: i18n.t('CHATCLEAN.INTERNAL_CHAT.TAB') },
  ] as const;

  return (
    <View style={tailwind.style('flex-row gap-5')}>
      {tabs.map(tab => {
        const selected = active === tab.key;
        return (
          <Pressable
            key={tab.key}
            onPress={() => !selected && onSelect(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={tailwind.style(
              'flex-row items-center gap-1.5 pb-1.5 border-b-2',
              selected ? 'border-gray-950' : 'border-transparent',
            )}>
            <Text
              style={tailwind.style(
                'text-[15px] font-inter-580-24',
                selected ? 'text-gray-950' : 'text-gray-700',
              )}>
              {tab.label}
            </Text>
            {tab.key === 'internal' && !!unread && (
              <View
                style={tailwind.style(
                  'min-w-[18px] h-[18px] px-1 rounded-full bg-ruby-800 items-center justify-center',
                )}>
                <Text style={tailwind.style('text-[11px] font-inter-580-24 text-white')}>
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};
