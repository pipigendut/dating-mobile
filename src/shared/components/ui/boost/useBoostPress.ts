/** The BoostButton's press bounce: scales the button and the zap, then calls onPress. */
import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
} from 'react-native-reanimated';

export function useBoostPress({ onPress, disabled, isChecking }: {
  onPress: () => void;
  disabled?: boolean;
  isChecking?: boolean;
}) {
  const pressScale = useSharedValue(1);
  const zapScale = useSharedValue(1);

  const handlePress = () => {
    if (disabled || isChecking) return;

    pressScale.value = withSequence(
      withTiming(0.88, { duration: 90 }),
      withTiming(1.07, { duration: 150 }),
      withTiming(1, { duration: 110 }),
    );
    zapScale.value = withSequence(
      withTiming(0.65, { duration: 80 }),
      withTiming(1.35, { duration: 160 }),
      withTiming(1, { duration: 110 }),
    );

    onPress();
  };

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));
  const zapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: zapScale.value }],
  }));

  return { handlePress, pressStyle, zapStyle };
}
