import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { brandType, useBrandColors } from '@/theme/brand';
import i18n from '@/i18n';

type TabKey = 'conversations' | 'internal';

const SIDE_PADDING = 16;
// The underline is narrower than the tab, as in the Figma tablist.
const INDICATOR_INSET = 16;
const SLIDE_DURATION = 300;

// ChatClean (CCV2-117): "Atendimentos | Chat interno" tablist with a sliding green underline.
export const InternalChatTabs = ({
  active,
  unread,
  onSelect,
}: {
  active: TabKey;
  unread: number | null;
  onSelect: (tab: TabKey) => void;
}) => {
  const colors = useBrandColors();
  const [tabWidth, setTabWidth] = useState(0);
  const tabs = [
    { key: 'conversations', label: i18n.t('CHATCLEAN.INTERNAL_CHAT.CONVERSATIONS_TAB') },
    { key: 'internal', label: i18n.t('CHATCLEAN.INTERNAL_CHAT.TAB') },
  ] as const;
  const activeIndex = active === 'internal' ? 1 : 0;

  const translateX = useSharedValue(0);
  const width = useSharedValue(0);

  // The first measure places the underline; later tab changes slide it.
  useEffect(() => {
    if (!tabWidth) return;
    const target = SIDE_PADDING + tabWidth * activeIndex + INDICATOR_INSET;
    const firstLayout = width.value === 0;
    width.value = tabWidth - INDICATOR_INSET * 2;
    translateX.value = firstLayout ? target : withTiming(target, { duration: SLIDE_DURATION });
  }, [tabWidth, activeIndex, translateX, width]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: width.value,
    transform: [{ translateX: translateX.value }],
  }));

  const onTabLayout = (event: LayoutChangeEvent) => setTabWidth(event.nativeEvent.layout.width);

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        paddingHorizontal: SIDE_PADDING,
        borderBottomWidth: 1,
        borderBottomColor: colors.outlineStrong,
      }}>
      {tabs.map(tab => {
        const selected = active === tab.key;
        return (
          <Pressable
            key={tab.key}
            onLayout={onTabLayout}
            onPress={() => !selected && onSelect(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={{
              flex: 1,
              height: 40,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}>
            <Text
              style={[
                brandType.label14,
                { color: selected ? colors.primary : colors.onSurfaceVariant },
              ]}>
              {tab.label}
            </Text>
            {tab.key === 'internal' && !!unread && (
              <View
                style={{
                  minWidth: 18,
                  height: 18,
                  paddingHorizontal: 4,
                  borderRadius: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary,
                }}>
                <Text style={[brandType.label11, { color: colors.onPrimary }]}>
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
      {tabWidth ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              bottom: -1,
              height: 2,
              borderRadius: 999,
              backgroundColor: colors.primary,
            },
            indicatorStyle,
          ]}
        />
      ) : null}
    </View>
  );
};
