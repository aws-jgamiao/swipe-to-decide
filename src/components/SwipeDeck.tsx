import { forwardRef, useImperativeHandle, useLayoutEffect, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, View } from 'react-native';
import type { Item } from '../decks';
import type { Vote } from '../game';
import { Card } from './Card';

const native = Platform.OS !== 'web';
const SWIPE = 100;

export type SwipeDeckHandle = { swipe: (v: Vote) => void };

type Props = {
  /** Cards still to swipe, top card first. */
  cards: Item[];
  /** Changes whenever the top card changes, to reset the drag position. */
  topKey: string;
  onVote: (v: Vote) => void;
  height: number;
};

type Controller = {
  pos: Animated.ValueXY;
  pan: ReturnType<typeof PanResponder.create>;
  busy: boolean;
  setOnVote: (fn: (v: Vote) => void) => void;
  fling: (v: Vote, dy?: number) => void;
  reset: () => void;
};

/** Drag state lives outside React render: the pan handlers and the fling animation mutate it. */
function createController(): Controller {
  const pos = new Animated.ValueXY();
  const springBack = () =>
    Animated.spring(pos, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: native }).start();
  let onVote: (v: Vote) => void = () => {};
  const c: Controller = {
    pos,
    busy: false,
    setOnVote: (fn) => {
      onVote = fn;
    },
    fling: (v, dy = 0) => {
      if (c.busy) return;
      c.busy = true;
      const toValue = v === 2 ? { x: 0, y: -1000 } : { x: v === 1 ? 700 : -700, y: dy };
      Animated.timing(pos, { toValue, duration: 260, useNativeDriver: native }).start(() => onVote(v));
    },
    reset: () => {
      pos.setValue({ x: 0, y: 0 });
      c.busy = false;
    },
    pan: PanResponder.create({
      onStartShouldSetPanResponder: () => !c.busy,
      onMoveShouldSetPanResponder: () => !c.busy,
      onPanResponderMove: (_, g) => pos.setValue({ x: g.dx, y: g.dy }),
      onPanResponderRelease: (_, g) => {
        if (-g.dy > SWIPE + 10 && -g.dy > Math.abs(g.dx)) c.fling(2);
        else if (g.dx > SWIPE) c.fling(1, g.dy);
        else if (g.dx < -SWIPE) c.fling(0, g.dy);
        else springBack();
      },
      onPanResponderTerminate: springBack,
    }),
  };
  return c;
}

export const SwipeDeck = forwardRef<SwipeDeckHandle, Props>(function SwipeDeck({ cards, topKey, onVote, height }, ref) {
  const [ctl] = useState(createController);
  const { pos } = ctl;

  useLayoutEffect(() => {
    ctl.setOnVote(onVote);
  }, [ctl, onVote]);

  // The flung card stays off-screen until the next card is on top, then the position resets.
  useLayoutEffect(() => {
    ctl.reset();
  }, [topKey, ctl]);

  useImperativeHandle(ref, () => ({ swipe: (v) => ctl.fling(v) }), [ctl]);

  const rotate = pos.x.interpolate({ inputRange: [-300, 0, 300], outputRange: ['-20deg', '0deg', '20deg'] });
  const stamps = {
    yes: pos.x.interpolate({ inputRange: [0, SWIPE], outputRange: [0, 1], extrapolate: 'clamp' }),
    no: pos.x.interpolate({ inputRange: [-SWIPE, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
    must: pos.y.interpolate({ inputRange: [-SWIPE, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
  };

  const [top, ...rest] = cards.slice(0, 3);

  return (
    <View style={[styles.stage, { height }]}>
      {rest
        .map((item, i) => (
          <View
            key={`${topKey}-${i}`}
            style={[styles.layer, { transform: [{ translateY: (i + 1) * 14 }, { scale: 1 - (i + 1) * 0.05 }] }]}
          >
            <Card item={item} />
          </View>
        ))
        .reverse()}
      {top && (
        <Animated.View
          key={topKey}
          {...ctl.pan.panHandlers}
          style={[styles.layer, styles.grab, { transform: [...pos.getTranslateTransform(), { rotate }] }]}
        >
          <Card item={top} stamps={stamps} />
        </Animated.View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  stage: { width: '100%', maxWidth: 370, alignSelf: 'center' },
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  grab: Platform.select({ web: { cursor: 'grab', userSelect: 'none' } as object, default: {} }),
});

/** A static stack for previews (setup and results). */
export function CardStack({ cards, height, label }: { cards: Item[]; height: number; label?: string }) {
  const [top, ...rest] = cards.slice(0, 3);
  return (
    <View style={[styles.stage, { height }]}>
      {rest
        .map((item, i) => (
          <View key={i} style={[styles.layer, { transform: [{ translateY: (i + 1) * 14 }, { scale: 1 - (i + 1) * 0.05 }] }]}>
            <Card item={item} />
          </View>
        ))
        .reverse()}
      {top && (
        <View style={styles.layer}>
          <Card item={top} label={label} />
        </View>
      )}
    </View>
  );
}
