import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ActionIcon } from '../components/Glyph';
import { SwipeDeck, type SwipeDeckHandle } from '../components/SwipeDeck';
import { Avatar } from '../components/ui';
import type { Item } from '../decks';
import { possessive, type Player, type Vote } from '../game';
import { fonts, useTheme } from '../theme';

type Props = {
  player: Player;
  /** This player's shuffled cards. */
  cards: Item[];
  index: number;
  turnKey: string;
  onVote: (v: Vote) => void;
};

export function PlayScreen({ player, cards, index, turnKey, onVote }: Props) {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const deck = useRef<SwipeDeckHandle>(null);
  const total = cards.length;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const keys: Record<string, Vote> = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2 };
    const onKey = (e: KeyboardEvent) => {
      const v = keys[e.key];
      if (v === undefined) return;
      e.preventDefault();
      deck.current?.swipe(v);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const buttons: { kind: 'nope' | 'must' | 'yes'; v: Vote; label: string; size: number; color: string }[] = [
    { kind: 'nope', v: 0, label: 'Nope', size: 72, color: '#2b1740' },
    { kind: 'must', v: 2, label: 'Must have', size: 56, color: t.blue },
    { kind: 'yes', v: 1, label: 'Yes', size: 72, color: t.coral },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        <Avatar player={player} />
        <Text style={[styles.name, { color: t.ink }]}>{possessive(player.name)} turn</Text>
        <Text style={[styles.count, { color: t.muted }]}>
          {Math.min(index + 1, total)} / {total}
        </Text>
      </View>
      <View style={[styles.prog, { backgroundColor: t.soft }]}>
        <View style={[styles.progFill, { width: `${(index / total) * 100}%`, backgroundColor: t.coral }]} />
      </View>

      <SwipeDeck
        ref={deck}
        cards={cards.slice(index)}
        topKey={`${turnKey}-${index}`}
        onVote={onVote}
        height={Math.max(360, Math.min(500, height * 0.58))}
      />

      <View style={styles.ctl}>
        {buttons.map((b) => (
          <Pressable
            key={b.kind}
            accessibilityRole="button"
            accessibilityLabel={b.label}
            onPress={() => deck.current?.swipe(b.v)}
            style={({ pressed }) => [
              styles.round,
              { width: b.size, height: b.size, borderRadius: b.size / 2, backgroundColor: t.dark ? '#fffaf0' : t.card },
              pressed && { transform: [{ scale: 0.9 }] },
            ]}
          >
            <ActionIcon kind={b.kind} size={b.size * 0.44} color={b.color} />
          </Pressable>
        ))}
      </View>
      <Text style={[styles.hint, { color: t.muted }]}>
        Drag right for yes, left for nope, up for must-have.{Platform.OS === 'web' ? ' Arrow keys work too.' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 460, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  name: { fontFamily: fonts.title, fontSize: 26, flexShrink: 1 },
  count: { marginLeft: 'auto', fontFamily: fonts.black, fontSize: 16 },
  prog: { height: 8, borderRadius: 9, overflow: 'hidden', marginBottom: 22 },
  progFill: { height: '100%' },
  ctl: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18, marginTop: 44 },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2b1740',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  hint: { fontFamily: fonts.bold, fontSize: 14, textAlign: 'center', marginTop: 14 },
});
