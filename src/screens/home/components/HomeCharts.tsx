import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { brandType, useBrandColors } from '@/theme/brand';

// ChatClean (CCV2-117): the animated charts of the home tab — the sparkline draws itself, the
// queue ring fills, the stage bars grow and the numbers count up each time the tab opens.

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const DRAW_DURATION = 900;
const EASE = Easing.out(Easing.cubic);

export const useCountUp = (target: number, playKey: number, duration = 700) => {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(reduceMotion ? target : 0);
  useEffect(() => {
    if (reduceMotion) {
      setValue(target);
      return undefined;
    }
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const progress = Math.min(1, (Date.now() - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, playKey, duration, reduceMotion]);
  return value;
};

const SPARK_WIDTH = 144;
const SPARK_HEIGHT = 48;
const SPARK_TOP = 8;
const SPARK_BOTTOM = 42;

export const Sparkline = ({ series, playKey }: { series: number[]; playKey: number }) => {
  const colors = useBrandColors();
  const reduceMotion = useReducedMotion();
  const { line, area, length, last } = useMemo(() => {
    const values = series.length > 1 ? series : [0, ...(series.length ? series : [0])];
    const max = Math.max(...values, 1);
    const step = SPARK_WIDTH / (values.length - 1);
    const points = values.map((value, index) => ({
      x: index * step,
      y: SPARK_BOTTOM - (value / max) * (SPARK_BOTTOM - SPARK_TOP),
    }));
    const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    const total = points.reduce(
      (sum, p, i) => (i ? sum + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) : 0),
      0,
    );
    return {
      line: path.join(' '),
      area: `${path.join(' ')} L${SPARK_WIDTH} ${SPARK_HEIGHT} L0 ${SPARK_HEIGHT} Z`,
      length: total,
      last: points[points.length - 1],
    };
  }, [series]);

  const draw = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    draw.value = 0;
    draw.value = withTiming(1, { duration: DRAW_DURATION, easing: EASE });
  }, [playKey, line, draw, reduceMotion]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - draw.value) }));
  const areaProps = useAnimatedProps(() => ({ opacity: draw.value }));
  const dotProps = useAnimatedProps(() => ({ r: draw.value > 0.95 ? 3.5 : 0 }));

  return (
    <Svg width={SPARK_WIDTH} height={SPARK_HEIGHT} accessible={false}>
      <Defs>
        <LinearGradient id="homeSparkArea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.onSurface} stopOpacity={0.28} />
          <Stop offset="1" stopColor={colors.onSurface} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <AnimatedPath d={area} fill="url(#homeSparkArea)" animatedProps={areaProps} />
      <AnimatedPath
        d={line}
        fill="none"
        stroke={colors.primary}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={`${length} ${length}`}
        animatedProps={lineProps}
      />
      <AnimatedCircle cx={last.x - 1} cy={last.y} fill={colors.primary} animatedProps={dotProps} />
    </Svg>
  );
};

const RING_SIZE = 48;
const RING_RADIUS = 16;
const RING_STROKE = 4;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export const QueueRing = ({ share, playKey }: { share: number; playKey: number }) => {
  const colors = useBrandColors();
  const reduceMotion = useReducedMotion();
  const fill = useSharedValue(reduceMotion ? share : 0);
  useEffect(() => {
    if (reduceMotion) {
      fill.value = share;
      return;
    }
    fill.value = 0;
    fill.value = withDelay(150, withTiming(share, { duration: DRAW_DURATION, easing: EASE }));
  }, [playKey, share, fill, reduceMotion]);
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_LENGTH * (1 - fill.value),
  }));
  const percent = useCountUp(Math.round(share * 100), playKey);
  return (
    <View
      style={{
        width: RING_SIZE,
        height: RING_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Svg
        width={RING_SIZE}
        height={RING_SIZE}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          stroke={colors.track}
          strokeWidth={RING_STROKE}
          fill="none"
        />
        <AnimatedCircle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          stroke={colors.primary}
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${RING_LENGTH} ${RING_LENGTH}`}
          animatedProps={ringProps}
        />
      </Svg>
      <Text style={[brandType.label11, { color: colors.onSurface }]}>{percent}%</Text>
    </View>
  );
};

const BAR_WIDTH = 23;
const BAR_MAX = 44;
const BAR_MIN = 6;
const BAR_STAGGER = 70;

const StageBar = ({
  height,
  color,
  index,
  playKey,
}: {
  height: number;
  color: string;
  index: number;
  playKey: number;
}) => {
  const reduceMotion = useReducedMotion();
  const grow = useSharedValue(reduceMotion ? height : 0);
  useEffect(() => {
    if (reduceMotion) {
      grow.value = height;
      return;
    }
    grow.value = 0;
    grow.value = withDelay(
      150 + index * BAR_STAGGER,
      withTiming(height, { duration: 520, easing: EASE }),
    );
  }, [playKey, height, index, grow, reduceMotion]);
  const style = useAnimatedStyle(() => ({ height: grow.value }));
  return (
    <Animated.View
      style={[
        {
          width: BAR_WIDTH,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
};

export const StageBars = ({ counts, playKey }: { counts: number[]; playKey: number }) => {
  const colors = useBrandColors();
  const max = Math.max(...counts, 1);
  // Lighter bars for the first stages, darker as the deal moves on, as in the Figma card.
  const palette = [
    colors.primaryContainer,
    colors.primaryContainer,
    colors.bar,
    colors.primary,
    colors.primary,
  ];
  return (
    <View style={{ height: BAR_MAX + 4, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      {counts.map((count, index) => (
        <StageBar
          key={index}
          index={index}
          playKey={playKey}
          color={palette[index] ?? colors.primary}
          height={count ? Math.max(BAR_MIN, (count / max) * BAR_MAX) : BAR_MIN}
        />
      ))}
    </View>
  );
};
