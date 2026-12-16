import React from 'react';
import { Text, View } from 'react-native';

import { brandType, useBrandColors } from '@/theme/brand';
import { useSideTabBarLayout } from '@/utils';

type SettingsHeaderProps = {
  title: string;
};

// ChatClean (CCV2-117): top app bar of the Figma tabs: left-aligned Alata title over a hairline.
export const SettingsHeader = ({ title }: SettingsHeaderProps) => {
  const colors = useBrandColors();
  const sideTabBar = useSideTabBarLayout();
  return (
    <View
      style={{
        paddingTop: (sideTabBar?.contentTopPadding ?? 0) + 18,
        paddingBottom: 11,
        paddingHorizontal: 16,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.outline,
      }}>
      <Text
        numberOfLines={1}
        accessibilityRole="header"
        style={[brandType.title24, { color: colors.onSurface }]}>
        {title}
      </Text>
    </View>
  );
};
