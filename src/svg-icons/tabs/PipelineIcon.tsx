import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { Rect } from 'react-native-svg';
import { TabIconProps, tabIconCanvas } from './frame';

// ChatClean (CCV2-120): the pipeline tab glyph, three kanban columns of different heights.
const COLUMNS = [
  { x: 13, height: 15 },
  { x: 21, height: 11 },
  { x: 29, height: 7 },
];

const Glyph = ({ filled }: { filled: boolean }) => {
  const tailwind = useTailwind();
  const ink = tailwind.color('text-gray-950');
  return (
    <>
      {COLUMNS.map(column => (
        <Rect
          key={column.x}
          x={column.x}
          y={7}
          width={6}
          height={column.height}
          rx={1.5}
          fill={filled ? ink : 'none'}
          stroke={ink}
          strokeWidth={1.5}
        />
      ))}
    </>
  );
};

export const PipelineIconOutline = ({ compact }: TabIconProps = {}) => (
  <Svg {...tabIconCanvas(compact, 48, 14)} fill="none">
    <Glyph filled={false} />
  </Svg>
);

export const PipelineIconFilled = ({ compact }: TabIconProps = {}) => (
  <Svg {...tabIconCanvas(compact, 48, 14)} fill="none">
    <Glyph filled />
  </Svg>
);
