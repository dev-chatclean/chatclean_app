import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { brandType, useBrandColors } from '@/theme/brand';

type BrandChipProps = {
  label: string;
  selected?: boolean;
  dotColor?: string;
  count?: number;
  onPress?: () => void;
};

// ChatClean (CCV2-117): filter chip of the Figma layout; the selected one is green.
export const BrandChip = ({ label, selected, dotColor, count, onPress }: BrandChipProps) => {
  const colors = useBrandColors();
  const ink = selected ? colors.primary : colors.onSurfaceVariant;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: 32,
        paddingHorizontal: 14,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? colors.primaryContainer : colors.surfaceContainer,
      }}>
      {dotColor ? (
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
      ) : null}
      <Text style={[brandType.label12, { color: ink }]}>
        {count === undefined ? label : `${label} · ${count}`}
      </Text>
    </Pressable>
  );
};
