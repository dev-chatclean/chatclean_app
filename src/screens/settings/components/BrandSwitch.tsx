import React, { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useBrandColors } from '@/theme/brand';

const TRACK_WIDTH = 44;
const TRACK_HEIGHT = 24;
const KNOB_SIZE = 16;
const KNOB_INSET = 4;
const KNOB_TRAVEL = TRACK_WIDTH - KNOB_SIZE - KNOB_INSET * 2;
const TOGGLE_DURATION = 250;

type BrandSwitchProps = {
  value: boolean;
  onValueChange: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
};

// ChatClean (CCV2-117): 44x24 switch of the Figma settings rows; the knob slides when toggled.
export const BrandSwitch = ({
  value,
  onValueChange,
  disabled,
  accessibilityLabel,
}: BrandSwitchProps) => {
  const colors = useBrandColors();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(value ? 1 : 0, { duration: TOGGLE_DURATION });
  }, [progress, value]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [colors.switchOff, colors.primary]),
  }));
  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * KNOB_TRAVEL }],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.switchKnob, colors.onPrimary],
    ),
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onValueChange}>
      <Animated.View
        style={[
          {
            width: TRACK_WIDTH,
            height: TRACK_HEIGHT,
            borderRadius: TRACK_HEIGHT / 2,
            padding: KNOB_INSET,
            opacity: disabled ? 0.5 : 1,
          },
          trackStyle,
        ]}>
        <Animated.View
          style={[{ width: KNOB_SIZE, height: KNOB_SIZE, borderRadius: KNOB_SIZE / 2 }, knobStyle]}
        />
      </Animated.View>
    </Pressable>
  );
};
