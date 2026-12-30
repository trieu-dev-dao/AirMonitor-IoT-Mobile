import { useEffect, useState } from "react";
import { Animated, Easing, AccessibilityInfo } from "react-native";
export function useEntrance(duration: number, delay = 0, enabled = true) {
  const [motion] = useState(
    () => new Animated.Value(enabled ? 0 : 1),
  );
  useEffect(() => {
    if (!enabled) {
      motion.setValue(1);
      return;
    }
    const animation = Animated.timing(motion, {
      toValue: 1,
      duration,
      delay,
      easing:
        duration === 820
          ? Easing.bezier(0.2, 0.8, 0.2, 1)
          : Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    });
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => true)
      .then((reduce) => {
        if (mounted) {
          if (reduce) motion.setValue(1);
          else animation.start();
        }
      });
    return () => {
      mounted = false;
      animation.stop();
    };
  }, [motion, duration, delay, enabled]);
  return motion;
}
