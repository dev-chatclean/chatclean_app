import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { TabIconProps, tabIconCanvas } from './frame';

// ChatClean (CCV2-117): the home tab glyph, drawn on the same canvas as the other tab icons.
const HOUSE_PATH = 'M13 15.2 24 6.5l11 8.7V24a2 2 0 0 1-2 2h-5.5v-6.5h-7V26H15a2 2 0 0 1-2-2v-8.8Z';

export const HomeIconOutline = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  return (
    <Svg {...tabIconCanvas(compact, 48, 16)} fill="none">
      <Path
        d={HOUSE_PATH}
        stroke={tailwind.color('text-gray-950')}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export const HomeIconFilled = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  return (
    <Svg {...tabIconCanvas(compact, 48, 16)} fill="none">
      <Path d={HOUSE_PATH} fill={tailwind.color('text-gray-950')} />
    </Svg>
  );
};
