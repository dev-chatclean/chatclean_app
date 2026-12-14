import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { BRAND_TAB_BAR_GAP, BRAND_TAB_BAR_HEIGHT } from '@/constants';
import { useAppSelector } from '@/hooks';
import { selectCurrentState } from '@/store/conversation/conversationHeaderSlice';
import { useTailwind } from '@/theme/useTailwind';
import { useHaptic } from '@/utils';
import i18n from '@/i18n';

// ChatClean (CCV2-117): phone tab bar, a floating dark green capsule; the selected tab shows
// its label in a green pill and the others show only the icon.

const BAR_COLOR = '#0E3B22';
// Frosted green: on iOS 26+ the system glass tinted green; older iOS blurs with a green
// tint on top; Android draws the community blur poorly, so it gets a denser tint instead.
const useLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
const GLASS_TINT = 'rgba(35, 122, 62, 0.55)';
const BAR_TINT = Platform.OS === 'ios' ? 'rgba(14, 59, 34, 0.5)' : 'rgba(14, 59, 34, 0.94)';
const BAR_BLUR_AMOUNT = 24;
const BAR_RADIUS = 24;
const ACTIVE_FILL = '#237A3E';
const ACTIVE_INK = '#FFFFFF';
const IDLE_INK = '#C4DDCB';

const TAB_LABELS: Record<string, string> = {
  Home: 'FOOTER.HOME',
  Inbox: 'FOOTER.NOTIFICATION',
  Conversations: 'FOOTER.CONVERSATION',
  Pipeline: 'CHATCLEAN.PIPELINE.TAB',
  Settings: 'FOOTER.SETTINGS',
};

const TabIcon = ({ name, color }: { name: string; color: string }) => (
  <Svg
    width={22}
    height={22}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round">
    {name === 'Home' ? (
      <Path d="M3.5 10.5 12 3.5l8.5 7V19a2 2 0 0 1-2 2H15v-6H9v6H5.5a2 2 0 0 1-2-2v-8.5Z" />
    ) : name === 'Conversations' ? (
      <Path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    ) : name === 'Pipeline' ? (
      <>
        <Rect x={3} y={7} width={18} height={13} rx={2} />
        <Path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <Path d="M3 13h18" />
      </>
    ) : name === 'Inbox' ? (
      <>
        <Path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
        <Path d="M10 20a2 2 0 0 0 4 0" />
      </>
    ) : (
      <>
        <Circle cx={12} cy={8} r={4} />
        <Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </>
    )}
  </Svg>
);

export const BrandTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const tailwind = useTailwind();
  const hapticSelection = useHaptic();
  const { bottom } = useSafeAreaInsets();
  const selecting = useAppSelector(selectCurrentState) === 'Select';
  const offset = Math.max(bottom - 14, BRAND_TAB_BAR_GAP);

  // The bar slides away while conversations are being bulk-selected, as the old bar did.
  const hideStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withSpring(selecting ? BRAND_TAB_BAR_HEIGHT + offset + 8 : 0, {
          damping: 24,
          stiffness: 360,
        }),
      },
    ],
  }));

  return (
    <Animated.View
      style={[
        tailwind.style('absolute left-4 right-4 flex-row items-center justify-around rounded-3xl'),
        {
          bottom: offset,
          height: BRAND_TAB_BAR_HEIGHT,
          shadowColor: BAR_COLOR,
          shadowOffset: { width: 0, height: 10 },
          shadowRadius: 18,
          shadowOpacity: 0.3,
          elevation: 12,
        },
        hideStyle,
      ]}>
      {useLiquidGlass ? (
        <GlassView
          glassEffectStyle="regular"
          tintColor={GLASS_TINT}
          colorScheme="dark"
          style={[tailwind.style('absolute inset-0'), { borderRadius: BAR_RADIUS }]}
        />
      ) : (
        <View
          style={[
            tailwind.style('absolute inset-0 overflow-hidden'),
            { borderRadius: BAR_RADIUS },
          ]}>
          {Platform.OS === 'ios' && (
            <BlurView
              blurType="dark"
              blurAmount={BAR_BLUR_AMOUNT}
              style={tailwind.style('absolute inset-0')}
            />
          )}
          <View style={[tailwind.style('absolute inset-0'), { backgroundColor: BAR_TINT }]} />
        </View>
      )}
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const ink = focused ? ACTIVE_INK : IDLE_INK;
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
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={
              options.tabBarAccessibilityLabel ?? i18n.t(TAB_LABELS[route.name] ?? route.name)
            }
            testID={options.tabBarTestID}
            style={[
              tailwind.style('flex-row items-center justify-center rounded-2xl px-4 h-11 gap-2'),
              focused ? { backgroundColor: ACTIVE_FILL } : null,
            ]}>
            <TabIcon name={route.name} color={ink} />
            {focused && (
              <Text
                numberOfLines={1}
                style={[tailwind.style('font-inter-580-24'), { fontSize: 13, color: ink }]}>
                {i18n.t(TAB_LABELS[route.name] ?? route.name)}
              </Text>
            )}
          </Pressable>
        );
      })}
    </Animated.View>
  );
};
