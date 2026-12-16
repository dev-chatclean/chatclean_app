import React from 'react';
import { Pressable } from 'react-native';

import { useBrandColors } from '@/theme/brand';

import { BrandIcon } from './BrandIcon';
import type { BrandIconName } from './brandIcons';

type BrandIconButtonProps = {
  icon: BrandIconName;
  label: string;
  onPress?: () => void;
  filled?: boolean;
  size?: number;
  color?: string;
};

// ChatClean (CCV2-117): round 40pt icon button of the Figma headers.
export const BrandIconButton = ({
  icon,
  label,
  onPress,
  filled,
  size = 22,
  color,
}: BrandIconButtonProps) => {
  const colors = useBrandColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed
          ? colors.outlineStrong
          : filled
            ? colors.surfaceContainer
            : 'transparent',
      })}>
      <BrandIcon name={icon} size={size} color={color ?? colors.onSurfaceVariant} />
    </Pressable>
  );
};
