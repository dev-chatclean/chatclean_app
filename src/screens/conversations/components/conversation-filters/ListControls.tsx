import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { BrandIcon } from '@/components-next/brand';
import { brandType, useBrandColors } from '@/theme/brand';

type SearchPillProps = {
  placeholder: string;
  // Opens a search screen when given; otherwise the pill is a text field.
  onPress?: () => void;
  value?: string;
  onChangeText?: (text: string) => void;
};

// ChatClean (CCV2-117): pill search bar of the Figma lists.
export const SearchPill = ({ placeholder, onPress, value, onChangeText }: SearchPillProps) => {
  const colors = useBrandColors();
  const containerStyle = {
    height: 40,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    borderRadius: 999,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: colors.surfaceContainer,
  };
  const icon = <BrandIcon name="search" size={20} color={colors.onSurfaceVariant} />;

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        onPress={onPress}
        style={({ pressed }) => [
          containerStyle,
          pressed ? { backgroundColor: colors.surfaceHigh } : null,
        ]}>
        {icon}
        <Text numberOfLines={1} style={[brandType.body14, { color: colors.onSurfaceVariant }]}>
          {placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={containerStyle}>
      {icon}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={[brandType.body14, { flex: 1, padding: 0, color: colors.onSurface }]}
      />
    </View>
  );
};

type FilterChipProps = {
  label: string;
  count?: number | null;
  selected: boolean;
  onPress: () => void;
};

// ChatClean (CCV2-117): 28pt quick filter chip ("Todas 12"); the selected one is green.
export const FilterChip = ({ label, count, selected, onPress }: FilterChipProps) => {
  const colors = useBrandColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: 28,
        paddingHorizontal: 14,
        borderRadius: 999,
        justifyContent: 'center',
        backgroundColor: selected ? colors.primaryContainer : colors.surfaceContainer,
      }}>
      <Text
        numberOfLines={1}
        style={[brandType.label12, { color: selected ? colors.primary : colors.onSurfaceVariant }]}>
        {count ? `${label} ${count}` : label}
      </Text>
    </Pressable>
  );
};

// Horizontal strip of chips, 44pt tall as in the Figma.
export const ChipRow = ({ children }: { children: React.ReactNode }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}>
    {children}
  </ScrollView>
);
