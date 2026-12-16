import React, { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';

import { BRAND_ICON_XML, ICON_BG, type BrandIconName } from './brandIcons';

type BrandIconProps = {
  name: BrandIconName;
  size?: number;
  color: string;
  // Fill of the round background that two-tone icons draw.
  background?: string;
};

export const BrandIcon = ({
  name,
  size = 24,
  color,
  background = 'transparent',
}: BrandIconProps) => {
  const xml = useMemo(
    () =>
      `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">${BRAND_ICON_XML[
        name
      ].replaceAll(ICON_BG, background)}</svg>`,
    [name, size, background],
  );
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
};
