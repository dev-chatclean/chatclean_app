import React from 'react';
import Animated, { ZoomIn, ZoomOut, useReducedMotion } from 'react-native-reanimated';

import { BrandIcon, PressableScale } from '@/components-next/brand';
import { useBrandColors } from '@/theme/brand';

const SIZE = 56;

type NewChatFabProps = {
  label: string;
  bottom: number;
  onPress: () => void;
};

// ChatClean (CCV2-117): green 56pt squircle FAB of the Figma lists ("Nova conversa").
export const NewChatFab = ({ label, bottom, onPress }: NewChatFabProps) => {
  const colors = useBrandColors();
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View
      entering={reduceMotion ? undefined : ZoomIn.springify().damping(16)}
      exiting={reduceMotion ? undefined : ZoomOut.duration(150)}
      style={{ position: 'absolute', right: 16, bottom }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={{
          width: SIZE,
          height: SIZE,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.primary,
          shadowColor: '#000000',
          shadowOpacity: 0.15,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        }}>
        <BrandIcon name="newChat" size={24} color={colors.onPrimary} />
      </PressableScale>
    </Animated.View>
  );
};
