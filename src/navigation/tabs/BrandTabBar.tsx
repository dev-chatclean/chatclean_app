import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandIcon, type BrandIconName } from '@/components-next/brand';
import { BRAND_TAB_BAR_HEIGHT } from '@/constants';
import { useAppSelector } from '@/hooks';
import { selectCurrentState } from '@/store/conversation/conversationHeaderSlice';
import { selectAllConversations } from '@/store/conversation/conversationSelectors';
import { brandType, useBrandColors } from '@/theme/brand';
import { useHaptic } from '@/utils';
import i18n from '@/i18n';

// ChatClean (CCV2-117): bottom navigation of the Figma layout — a flat bar where the selected
// tab gets a green pill that grows in, and Conversas shows how many chats have unread messages.

const TABS: Record<string, { label: string; icon: BrandIconName; activeIcon: BrandIconName }> = {
  Home: { label: 'CHATCLEAN.TABS.HOME', icon: 'home', activeIcon: 'homeFilled' },
  Conversations: { label: 'CHATCLEAN.TABS.CONVERSATIONS', icon: 'chat', activeIcon: 'chatFilled' },
  Pipeline: { label: 'CHATCLEAN.TABS.PIPELINE', icon: 'pipeline', activeIcon: 'pipelineFilled' },
  Settings: { label: 'CHATCLEAN.TABS.SETTINGS', icon: 'settings', activeIcon: 'settingsFilled' },
  Profile: { label: 'CHATCLEAN.TABS.PROFILE', icon: 'person', activeIcon: 'person' },
};

const PILL_WIDTH = 56;
const PILL_HEIGHT = 32;
const MAX_BADGE = 99;

const TabButton = ({
  routeName,
  focused,
  badge,
  onPress,
  onLongPress,
  testID,
}: {
  routeName: string;
  focused: boolean;
  badge?: number;
  onPress: () => void;
  onLongPress: () => void;
  testID?: string;
}) => {
  const colors = useBrandColors();
  const tab = TABS[routeName];
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = focused
      ? withSpring(1, { damping: 18, stiffness: 260 })
      : withTiming(0, { duration: 160 });
  }, [focused, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: 0.55 + 0.45 * progress.value }],
  }));

  const label = i18n.t(tab?.label ?? routeName);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      testID={testID}
      style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: PILL_WIDTH,
          height: PILL_HEIGHT,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Animated.View
          style={[
            {
              position: 'absolute',
              inset: 0,
              borderRadius: PILL_HEIGHT / 2,
              backgroundColor: colors.primaryContainer,
            },
            pillStyle,
          ]}
        />
        {tab ? (
          <BrandIcon
            name={focused ? tab.activeIcon : tab.icon}
            size={22}
            color={focused ? colors.primary : colors.onSurfaceVariant}
          />
        ) : null}
      </View>
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 2,
            left: '50%',
            marginLeft: 2,
            height: 16,
            minWidth: 22,
            paddingHorizontal: 4,
            borderRadius: 8,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={[brandType.label11, { color: colors.onPrimary }]}>
            {badge > MAX_BADGE ? `${MAX_BADGE}+` : badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
};

export const BrandTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const colors = useBrandColors();
  const hapticSelection = useHaptic();
  const { bottom } = useSafeAreaInsets();
  const selecting = useAppSelector(selectCurrentState) === 'Select';
  const unreadChats = useAppSelector(selectAllConversations).filter(
    conversation => conversation.unreadCount > 0,
  ).length;
  const height = BRAND_TAB_BAR_HEIGHT + bottom;

  // The bar slides away while conversations are being bulk-selected, as the old bar did.
  const hideStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: withSpring(selecting ? height : 0, { damping: 24, stiffness: 360 }) },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height,
          paddingTop: 8,
          paddingHorizontal: 8,
          paddingBottom: bottom,
          flexDirection: 'row',
          backgroundColor: colors.surfaceLow,
          borderTopWidth: 1,
          borderTopColor: colors.outlineStrong,
        },
        hideStyle,
      ]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const onPress = () => {
          hapticSelection?.();
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };
        return (
          <TabButton
            key={route.key}
            routeName={route.name}
            focused={focused}
            badge={route.name === 'Conversations' ? unreadChats : undefined}
            onPress={onPress}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            testID={options.tabBarTestID}
          />
        );
      })}
    </Animated.View>
  );
};
