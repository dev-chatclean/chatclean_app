import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { TabIconProps, tabIconCanvas } from './frame';

// ChatClean (CCV2-120): the pipeline tab glyph, a briefcase drawn on a 24px grid and placed on
// the same canvas as the other tab icons.
const GLYPH_TRANSFORM = 'translate(13 3.5) scale(0.92)';
const HANDLE_PATH = 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2';

const Briefcase = ({ filled }: { filled: boolean }) => {
  const tailwind = useTailwind();
  const ink = tailwind.color('text-gray-950');
  const paper = tailwind.color('bg-white');
  return (
    <G transform={GLYPH_TRANSFORM} strokeLinecap="round" strokeLinejoin="round">
      <Path d={HANDLE_PATH} stroke={ink} strokeWidth={1.6} fill="none" />
      <Rect
        x={3}
        y={7}
        width={18}
        height={13}
        rx={2}
        fill={filled ? ink : 'none'}
        stroke={ink}
        strokeWidth={1.6}
      />
      <Path d="M3 13h18" stroke={filled ? paper : ink} strokeWidth={1.6} />
    </G>
  );
};

export const PipelineIconOutline = ({ compact }: TabIconProps = {}) => (
  <Svg {...tabIconCanvas(compact, 48, 14)} fill="none">
    <Briefcase filled={false} />
  </Svg>
);

export const PipelineIconFilled = ({ compact }: TabIconProps = {}) => (
  <Svg {...tabIconCanvas(compact, 48, 14)} fill="none">
    <Briefcase filled />
  </Svg>
);
