import React, { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';

import { BRAND_ICON_XML, ICON_BG, type BrandIconName } from './brandIcons';

// ChatClean (CCV2-125): these Figma exports draw their glyph at about half the Material size
// (an X of 7 units in a 24 frame), so they looked tiny next to the other icons. Zoom the
// viewBox on the centre so the glyph reaches the usual Material proportion.
const COMPACT_GLYPHS = new Set<BrandIconName>([
  'arrowBack',
  'attach',
  'back',
  'close',
  'filter',
  'lock',
  'login',
  'markAllRead',
  'message',
  'moreHoriz',
  'moreVert',
  'qrCode',
  'resolve',
  'sort',
  'sparkle',
  'sync',
  'transfer',
  'tune',
]);
const FULL_VIEW_BOX = '0 0 24 24';
const COMPACT_VIEW_BOX = '5.15 5.15 13.7 13.7';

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
      `<svg width="${size}" height="${size}" viewBox="${COMPACT_GLYPHS.has(name) ? COMPACT_VIEW_BOX : FULL_VIEW_BOX}" fill="none">${BRAND_ICON_XML[
        name
      ].replaceAll(ICON_BG, background)}</svg>`,
    [name, size, background],
  );
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
};
