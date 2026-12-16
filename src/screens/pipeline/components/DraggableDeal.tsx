import React, { useMemo, useRef, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import type { Deal } from '../pipelineTypes';

// ChatClean (CCV2-126): holding a card lifts it so it can be dragged to another stage, as on
// the web board. A quick swipe still scrolls the column or the board.
export const LONG_PRESS_MS = 300;

export type DragPoint = { absoluteX: number; absoluteY: number };

export type DragStart = DragPoint & {
  deal: Deal;
  // Where the finger is inside the card, so the lifted copy stays under it.
  grabX: number;
  grabY: number;
  width: number;
};

export const DraggableDeal = ({
  deal,
  children,
  onDragStart,
  onDragMove,
  onDrop,
  onDragEnd,
}: {
  deal: Deal;
  children: ReactNode;
  onDragStart: (start: DragStart) => void;
  onDragMove: (point: DragPoint) => void;
  onDrop: () => void;
  onDragEnd: () => void;
}) => {
  const width = useRef(0);
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activateAfterLongPress(LONG_PRESS_MS)
        .onStart(event =>
          onDragStart({
            deal,
            absoluteX: event.absoluteX,
            absoluteY: event.absoluteY,
            grabX: event.x,
            grabY: event.y,
            width: width.current,
          }),
        )
        .onUpdate(event => onDragMove({ absoluteX: event.absoluteX, absoluteY: event.absoluteY }))
        .onEnd((_event, success) => {
          if (success) onDrop();
        })
        .onFinalize(onDragEnd),
    [deal, onDragStart, onDragMove, onDrop, onDragEnd],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View
        onLayout={event => {
          width.current = event.nativeEvent.layout.width;
        }}>
        {children}
      </View>
    </GestureDetector>
  );
};
