/** The particle, ring and glow effects drawn around the BoostButton. */
import React, { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withDelay,
  interpolate,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';

// ─── Constants ───────────────────────────────────────────────────────────────

export const COLORS = {
  purple: '#7B2FFF',
  pink: '#FF6B9D',
  magenta: '#C850C0',
  amber: '#FFD23F',
  orange: '#FF8C42',
  white: '#ffffff',
};

export const SPARK_CONFIGS = [
  { angle: 90, speed: 2.6, size: 7, color: COLORS.amber, delay: 0 },
  { angle: 68, speed: 3.1, size: 6, color: COLORS.pink, delay: 120 },
  { angle: 112, speed: 2.9, size: 6, color: COLORS.purple, delay: 240 },
  { angle: 80, speed: 3.5, size: 8, color: COLORS.orange, delay: 60 },
  { angle: 100, speed: 2.4, size: 5, color: COLORS.magenta, delay: 180 },
  { angle: 55, speed: 3.8, size: 5, color: COLORS.amber, delay: 300 },
  { angle: 125, speed: 3.2, size: 6, color: COLORS.pink, delay: 90 },
  { angle: 90, speed: 2.8, size: 7, color: COLORS.orange, delay: 400 },
];

// ─── Spark particle ──────────────────────────────────────────────────────────

interface SparkProps {
  angle: number;
  speed: number;
  size: number;
  color: string;
  delay: number;
  active: boolean;
  originX: number;
  originY: number;
}

export const Spark: React.FC<SparkProps> = ({
  angle, size, color, delay, active, originX, originY,
}) => {
  const progress = useSharedValue(0);

  const rad = (angle * Math.PI) / 180;
  const maxDist = 180 + Math.random() * 100;
  const tx = Math.cos(rad) * maxDist;
  const ty = Math.sin(rad) * maxDist;

  useEffect(() => {
    if (active) {
      progress.value = 0;
      progress.value = withDelay(
        delay,
        withRepeat(
          withTiming(1, {
            duration: 800 + Math.random() * 300,
            easing: Easing.out(Easing.quad),
          }),
          -1,
          false,
        ),
      );
    } else {
      cancelAnimation(progress);
      progress.value = withTiming(0, { duration: 200 });
    }
  }, [active]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const gravityY = 15 * p * p;
    return {
      opacity: interpolate(p, [0, 0.1, 0.8, 1], [0, 1, 0.8, 0]),
      transform: [
        { translateX: interpolate(p, [0, 1], [0, tx]) },
        { translateY: interpolate(p, [0, 1], [0, ty]) + gravityY },
        { scale: interpolate(p, [0, 0.1, 1], [0.4, 1.5, 0.2]) },
      ] as any,
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          left: originX - size / 2,
          top: originY - size / 2,
        },
        animStyle,
      ]}
    />
  );
};

// ─── Rotating ring ────────────────────────────────────────────────────────────

export const RotatingRing: React.FC<{ active: boolean; wrapperSize: number }> = ({ active, wrapperSize }) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = 0;
    rotation.value = withRepeat(
      withTiming(360, {
        duration: active ? 4000 : 6000,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
  }, [active]);

  const style = useAnimatedStyle(() => ({
    opacity: active ? 1 : 0.3,
    transform: [
      {
        rotate: interpolate(rotation.value, [0, 360], [0, 360]) + 'deg',
      },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: wrapperSize,
          height: wrapperSize,
          borderRadius: wrapperSize / 2,
          borderWidth: 2,
          borderTopColor: COLORS.purple,
          borderRightColor: COLORS.pink,
          borderBottomColor: COLORS.magenta,
          borderLeftColor: COLORS.purple,
        },
        style,
      ]}
    />
  );
};

export const PulseGlow: React.FC<{ active: boolean }> = ({ active }) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    if (active) {
      scale.value = withRepeat(
        withTiming(1.4, { duration: 1500, easing: Easing.out(Easing.quad) }),
        -1,
        false
      );
      opacity.value = withRepeat(
        withTiming(0, { duration: 1500, easing: Easing.out(Easing.quad) }),
        -1,
        false
      );
    } else {
      scale.value = withTiming(1);
      opacity.value = withTiming(0);
    }
  }, [active]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: '100%',
          height: '100%',
          borderRadius: 999,
          backgroundColor: COLORS.purple,
        },
        style,
      ]}
    />
  );
};
