import React from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { Zap } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../hooks/useTheme';
import { darkColors, glass } from '../../theme/theme';
import { COLORS, PulseGlow, RotatingRing, Spark, SPARK_CONFIGS } from './boost/BoostEffects';
import { useBoostPress } from './boost/useBoostPress';
import { styles } from './BoostButton.styles';

// Default size if not provided
const DEFAULT_SIZE = 44;

export interface BoostButtonProps {
  isActive: boolean;
  isChecking?: boolean;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  /** "glass" on a photo; "surface" on the page background. */
  tone?: 'glass' | 'surface';
}

export const BoostButton: React.FC<BoostButtonProps> = ({
  isActive,
  isChecking,
  onPress,
  disabled,
  size = DEFAULT_SIZE,
  tone = 'glass',
}) => {
  const { colors } = useTheme();
  const { handlePress, pressStyle, zapStyle } = useBoostPress({ onPress, disabled, isChecking });

  const btnSize = size;
  const ringPad = size * 0.13;
  const wrapperSize = size + ringPad * 2;

  const CANVAS_WIDTH = 300;
  const CANVAS_HEIGHT = 400;
  const originX = CANVAS_WIDTH / 2;
  const originY = CANVAS_HEIGHT / 2 + (wrapperSize / 2);

  const onPhoto = tone === 'glass';
  const idle = onPhoto
    ? { backgroundColor: glass.background, borderColor: glass.border }
    : { backgroundColor: colors.surface2, borderColor: colors.border };
  // Amber reads on the frosted dark of a photo in both themes.
  const zapColor = onPhoto ? darkColors.amber : colors.amber;

  return (
    <View style={styles.container}>
      {/* Spark canvas */}
      <View pointerEvents="none" style={styles.sparkCanvas}>
        {SPARK_CONFIGS.map((cfg, i) => (
          <Spark
            key={i}
            {...cfg}
            active={isActive}
            originX={originX}
            originY={originY}
          />
        ))}
      </View>

      {/* The ring draws outside the button without taking up room in the layout. */}
      <Animated.View style={[styles.btnWrapper, pressStyle, { width: wrapperSize, height: wrapperSize, margin: -ringPad }]}>
        <PulseGlow active={isActive} />
        {isActive && <RotatingRing active={isActive} wrapperSize={wrapperSize} />}

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePress}
          disabled={disabled || isChecking}
          accessibilityRole="button"
          accessibilityLabel={isActive ? 'Boost active' : 'Boost'}
          accessibilityState={{ disabled: !!(disabled || isChecking), busy: !!isChecking }}
          hitSlop={Math.max(0, (44 - btnSize) / 2)}
          style={[styles.touchable, { width: btnSize, height: btnSize, borderRadius: btnSize / 2 }]}
        >
          {isActive ? (
            <LinearGradient
              colors={[COLORS.purple, COLORS.magenta, COLORS.pink]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.btnInner, { width: btnSize, height: btnSize, borderRadius: btnSize / 2 }]}
            >
              {isChecking ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Animated.View style={zapStyle}>
                  <Zap size={btnSize * 0.45} color={COLORS.white} fill={COLORS.white} strokeWidth={2} />
                </Animated.View>
              )}
            </LinearGradient>
          ) : (
            <View style={[styles.btnInner, styles.idle, idle, { width: btnSize, height: btnSize, borderRadius: btnSize / 2 }]}>
              {isChecking ? (
                <ActivityIndicator size="small" color={zapColor} />
              ) : (
                <Animated.View style={zapStyle}>
                  <Zap size={btnSize * 0.45} color={zapColor} fill={zapColor} strokeWidth={1.6} />
                </Animated.View>
              )}
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

export default BoostButton;
