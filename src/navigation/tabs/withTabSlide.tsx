import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ParamListBase, useNavigation, useRoute } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

// ChatClean (CCV2-131): switching tabs slides the new page in from the side of the tab that was
// picked (a tab to the right comes in from the right), with a short fade. bottom-tabs 6 has no
// scene animation and hides the old page at once, so only the page coming in moves.
const SLIDE_DISTANCE = 0.3; // share of the screen width the page starts away from its place
const SLIDE_TIMING = { duration: 260, easing: Easing.out(Easing.cubic) };

// Tab on screen, shared by every tab page. The navigator key is new each time the tabs mount
// (e.g. after logging in again), so a fresh set of tabs never slides from a stale tab.
let focusedTab: { navigatorKey: string; index: number } | null = null;

export const withTabSlide = (Screen: React.ComponentType) => {
  const TabSlideScene = () => {
    const navigation = useNavigation<BottomTabNavigationProp<ParamListBase>>();
    const route = useRoute();
    const { width } = useWindowDimensions();
    const hiddenOnBlur = useRef(false);

    const tabIndex = () => navigation.getState().routes.findIndex(({ key }) => key === route.key);
    const slideDirection = () =>
      focusedTab?.navigatorKey === navigation.getState().key
        ? Math.sign(tabIndex() - focusedTab.index)
        : 0;

    // A tab opened for the first time mounts already away from its place, so it never shows a
    // frame in the final position before sliding.
    const [firstDirection] = useState(slideDirection);
    const translateX = useSharedValue(firstDirection * width * SLIDE_DISTANCE);
    const opacity = useSharedValue(firstDirection === 0 ? 1 : 0);

    useEffect(() => {
      const enter = () => {
        const direction = slideDirection();
        focusedTab = { navigatorKey: navigation.getState().key, index: tabIndex() };
        if (direction === 0) {
          // Focus came back without a tab change (e.g. a screen over the tabs closed).
          if (hiddenOnBlur.current) opacity.value = 1;
          hiddenOnBlur.current = false;
          return;
        }
        hiddenOnBlur.current = false;
        translateX.value = direction * width * SLIDE_DISTANCE;
        opacity.value = 0;
        translateX.value = withTiming(0, SLIDE_TIMING);
        opacity.value = withTiming(1, SLIDE_TIMING);
      };
      if (navigation.isFocused()) enter();
      const removeFocus = navigation.addListener('focus', enter);
      // Leaving for another tab: hide now, so the next visit starts from the side, not in place.
      const removeBlur = navigation.addListener('blur', () => {
        if (navigation.getState().index === tabIndex()) return;
        hiddenOnBlur.current = true;
        opacity.value = 0;
      });
      return () => {
        removeFocus();
        removeBlur();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [width]);

    const slideStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateX: translateX.value }],
    }));

    return (
      <Animated.View style={[styles.scene, slideStyle]}>
        <Screen />
      </Animated.View>
    );
  };
  return TabSlideScene;
};

const styles = StyleSheet.create({
  scene: { flex: 1 },
});
