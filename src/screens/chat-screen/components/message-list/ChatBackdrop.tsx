import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { useBrandColors } from '@/theme/brand';

const DOT_SPACING = 18;
const DOT_RADIUS = 1.5;
const DOT_OPACITY = 0.08;

// ChatClean (CCV2-117): the dotted chat wallpaper of the Figma, drawn once as an SVG pattern.
export const ChatBackdrop = () => {
  const colors = useBrandColors();
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.chatBackground }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="chatDots"
            patternUnits="userSpaceOnUse"
            width={DOT_SPACING}
            height={DOT_SPACING}>
            <Circle
              cx={DOT_SPACING / 2}
              cy={DOT_SPACING / 2}
              r={DOT_RADIUS}
              fill={colors.primary}
              fillOpacity={DOT_OPACITY}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#chatDots)" />
      </Svg>
    </View>
  );
};
