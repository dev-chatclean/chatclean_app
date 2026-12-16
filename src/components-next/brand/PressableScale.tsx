import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESSED_SCALE = 0.97;
const PRESS_DURATION = 120;

type PressableScaleProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

// ChatClean (CCV2-117): every tappable card shrinks a little while pressed, as in the prototype.
export const PressableScale = ({ style, onPressIn, onPressOut, ...props }: PressableScaleProps) => {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...props}
      style={[style, animatedStyle]}
      onPressIn={event => {
        scale.value = withTiming(PRESSED_SCALE, { duration: PRESS_DURATION });
        onPressIn?.(event);
      }}
      onPressOut={event => {
        scale.value = withTiming(1, { duration: PRESS_DURATION });
        onPressOut?.(event);
      }}
    />
  );
};
