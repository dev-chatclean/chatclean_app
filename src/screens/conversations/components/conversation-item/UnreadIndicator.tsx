import React from 'react';
import { Text, View } from 'react-native';

import { brandType, useBrandColors } from '@/theme/brand';

type UnreadIndicatorProps = {
  count: number;
};

// ChatClean (CCV2-117): green unread counter of the Figma list.
export const UnreadIndicator = ({ count }: UnreadIndicatorProps) => {
  const colors = useBrandColors();
  return (
    <View
      style={{
        minWidth: 20,
        height: 20,
        paddingHorizontal: 6,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
      }}>
      <Text style={[brandType.label12, { letterSpacing: 0, color: colors.onPrimary }]}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
};
