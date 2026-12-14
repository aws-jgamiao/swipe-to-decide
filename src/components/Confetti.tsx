import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { CARD_COLORS } from '../decks';

const PIECES = 70;
const native = Platform.OS !== 'web';
const COLORS = [...CARD_COLORS, '#fffaf0', '#2b1740'];

/** Small seeded random, so the layout is a pure function of the burst number. */
function seeded(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function layout(burst: number, width: number) {
  const rnd = seeded(burst + 1);
  return Array.from({ length: PIECES }, (_, i) => ({
    x: rnd() * width,
    color: COLORS[i % COLORS.length],
    spin: 360 + rnd() * 540,
    drift: (rnd() - 0.5) * 120,
    duration: 1800 + rnd() * 1800,
    delay: rnd() * 500,
  }));
}

/** Falling confetti. Change `burst` to fire again. Skipped when Reduce Motion is on. */
export function Confetti({ burst }: { burst: number }) {
  const { width, height } = useWindowDimensions();
  const [reduce, setReduce] = useState(false);
  const [progress] = useState(() => Array.from({ length: PIECES }, () => new Animated.Value(0)));
  const pieces = useMemo(() => layout(burst, width), [burst, width]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduce)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!burst || reduce) return;
    progress.forEach((v) => v.setValue(0));
    const anims = progress.map((v, i) =>
      Animated.timing(v, {
        toValue: 1,
        duration: pieces[i].duration,
        delay: pieces[i].delay,
        easing: Easing.linear,
        useNativeDriver: native,
      }),
    );
    Animated.parallel(anims).start();
    return () => anims.forEach((a) => a.stop());
  }, [burst, reduce, progress, pieces]);

  if (!burst || reduce) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.piece,
            {
              left: p.x,
              backgroundColor: p.color,
              transform: [
                { translateY: progress[i].interpolate({ inputRange: [0, 1], outputRange: [-30, height + 40] }) },
                { translateX: progress[i].interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { rotate: progress[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, width: 10, height: 16, borderRadius: 3 },
});
