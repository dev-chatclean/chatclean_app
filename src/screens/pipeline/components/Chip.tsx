import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';

import { BRAND_GREEN } from '../pipelineUtils';

export const Chip = ({
  label,
  selected,
  onPress,
  dotColor,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  dotColor?: string;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[
        tailwind.style('h-9 px-3.5 rounded-full flex-row items-center gap-2 border'),
        selected
          ? { backgroundColor: BRAND_GREEN, borderColor: BRAND_GREEN }
          : tailwind.style('bg-white border-gray-300'),
      ]}>
      {dotColor ? (
        <View style={[tailwind.style('h-2.5 w-2.5 rounded-full'), { backgroundColor: dotColor }]} />
      ) : null}
      <Text
        numberOfLines={1}
        style={tailwind.style(
          'text-[14px] font-inter-medium-24',
          selected ? 'text-white' : 'text-gray-900',
        )}>
        {label}
      </Text>
    </Pressable>
  );
};

export const SectionLabel = ({ text }: { text: string }) => {
  const tailwind = useTailwind();
  return (
    <Text style={tailwind.style('text-[13px] font-inter-580-24 uppercase text-gray-700')}>
      {text}
    </Text>
  );
};
