import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { brandType, useBrandColors } from '@/theme/brand';

// ChatClean (CCV2-117): chips of the Figma modals. "solid" turns green when picked (stages,
// filters); "tonal" turns light green (people), as in the new opportunity form.
export const Chip = ({
  label,
  selected,
  onPress,
  dotColor,
  tone = 'solid',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  dotColor?: string;
  tone?: 'solid' | 'tonal';
}) => {
  const colors = useBrandColors();
  const solid = tone === 'solid';
  const background = selected
    ? solid
      ? colors.primary
      : colors.primaryContainer
    : colors.surfaceContainer;
  const ink = selected ? (solid ? colors.onPrimary : colors.primary) : colors.onSurfaceVariant;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      hitSlop={4}
      style={({ pressed }) => ({
        height: 28,
        paddingHorizontal: 14,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: background,
        opacity: pressed ? 0.8 : 1,
      })}>
      {dotColor ? (
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: dotColor,
            borderWidth: selected && solid ? 1 : 0,
            borderColor: colors.onPrimary,
          }}
        />
      ) : null}
      <Text numberOfLines={1} style={[brandType.label12, { color: ink }]}>
        {label}
      </Text>
    </Pressable>
  );
};

export const SectionLabel = ({ text }: { text: string }) => {
  const colors = useBrandColors();
  return <Text style={[brandType.label12, { color: colors.onSurfaceVariant }]}>{text}</Text>;
};
