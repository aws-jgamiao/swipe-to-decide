import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { CardStack } from '../components/SwipeDeck';
import { Glyph } from '../components/Glyph';
import { Avatar, Button } from '../components/ui';
import type { Player, Ranked } from '../game';
import { fonts, useTheme } from '../theme';

type Props = {
  ranked: Ranked[];
  players: Player[];
  onAgain: () => void;
  onRematch: () => void;
  onCelebrate: () => void;
  /** Live rooms: only the host gets the buttons; everyone else sees this line. */
  waitingText?: string;
  /** Live rooms: the host's chaos pick, replayed on every phone. */
  chaosFrom?: { pos: number; seq: number } | null;
  /** Live rooms: ask the host to pick, instead of picking on this phone. */
  onChaos?: () => void;
};

export function ResultScreen({ ranked, players, onAgain, onRematch, onCelebrate, waitingText, chaosFrom, onChaos }: Props) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const wide = width >= 820;
  const [hot, setHot] = useState<number | null>(null);
  const [chaos, setChaos] = useState<Ranked | null>(null);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const best = ranked[0];
  const match = best.all;
  const shown = chaos ?? best;
  const max = players.length * 2;
  const pool = ranked.slice(0, 3);

  const lead = match
    ? `Everyone said yes to ${best.item.name}.${
        best.stars.length ? ` ${best.stars.map((p) => p.name).join(' and ')} starred it.` : ''
      } Decision made.`
    : `${best.item.name} came closest with ${best.yes.length} of ${players.length} yes votes. Rematch the top 3, or let chaos decide.`;

  /** Light up the top options in turn, then land on `finalPos` (random if not given). */
  const spin = (finalPos?: number) => {
    if (timer.current) clearTimeout(timer.current);
    setSpinning(true);
    setChaos(null);
    const target = finalPos ?? Math.floor(Math.random() * pool.length);
    const steps = 4 * pool.length + target;
    let n = 0;
    const tick = () => {
      setHot(n % pool.length);
      if (n < steps) {
        n++;
        timer.current = setTimeout(tick, 60 + n * 14);
      } else {
        setChaos(pool[target]);
        setSpinning(false);
        onCelebrate();
      }
    };
    tick();
  };

  // Replay the host's pick when it arrives.
  const chaosSeq = chaosFrom?.seq;
  useEffect(() => {
    if (chaosSeq === undefined || !chaosFrom) return;
    const id = setTimeout(() => spin(Math.min(chaosFrom.pos, pool.length - 1)), 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaosSeq]);

  return (
    <View style={[styles.wrap, wide && styles.row]}>
      <View style={wide ? { flex: 0.9 } : undefined}>
        <CardStack
          cards={[shown.item]}
          height={Math.max(300, Math.min(440, height * 0.5))}
          label={chaos ? 'Chaos pick' : match ? 'Winner' : 'Closest'}
        />
      </View>

      <View style={wide ? { flex: 1.1 } : undefined}>
        <Text style={[styles.h2, { color: t.ink }]} accessibilityRole="header">
          {match ? "It's a match!" : 'No unanimous yes'}
        </Text>
        <Text style={[styles.lead, { color: t.muted }]}>{lead}</Text>

        <View style={styles.rank}>
          {ranked.map((r, i) => (
            <View
              key={r.index}
              style={[
                styles.li,
                { backgroundColor: t.card },
                hot === i && { borderColor: t.coral, transform: [{ scale: 1.03 }] },
              ]}
            >
              <View style={[styles.ic, { backgroundColor: r.item.color }]}>
                <Glyph name={r.item.glyph} size={30} color="#fffaf0" strokeWidth={8} />
              </View>
              <View style={styles.liBody}>
                <View style={styles.liTop}>
                  <Text style={[styles.liName, { color: t.ink }]}>{r.item.name}</Text>
                  {r.all && <Text style={[styles.all, { backgroundColor: t.coral }]}>Everyone</Text>}
                </View>
                <View style={styles.meter}>
                  <View style={[styles.track, { backgroundColor: t.soft }]}>
                    <View style={{ width: `${(r.score / max) * 100}%`, height: '100%', backgroundColor: t.ink }} />
                  </View>
                  <View style={styles.who}>
                    {r.yes.map((p, j) => (
                      <View key={p.id} style={{ marginLeft: j ? -6 : 0 }}>
                        <Avatar player={p} size={26} ring={r.stars.includes(p) ? t.blue : t.card} />
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.chaos, { color: t.ink }]} accessibilityLiveRegion="polite">
          {chaos ? `Chaos says: ${chaos.item.name}` : ''}
        </Text>
        {waitingText ? (
          <Text style={[styles.lead, { color: t.muted }]}>{waitingText}</Text>
        ) : (
          <View style={styles.btns}>
            <Button label="New round" onPress={onAgain} />
            {ranked.length > 3 && <Button label="Rematch top 3" variant="ghost" onPress={onRematch} />}
            <Button label="Chaos pick" variant="ghost" onPress={() => (onChaos ? onChaos() : spin())} disabled={spinning} />
          </View>
        )}
        <Text style={[styles.note, { color: t.muted }]}>Blue ring = starred as a must-have. Stars count double.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 32 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  h2: { fontFamily: fonts.title, fontSize: 46, lineHeight: 50, marginTop: 8 },
  lead: { fontFamily: fonts.bold, fontSize: 16, marginTop: 10, marginBottom: 20 },
  rank: { gap: 10 },
  li: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 12,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  ic: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  liBody: { flex: 1, gap: 6 },
  liTop: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  liName: { fontFamily: fonts.black, fontSize: 16 },
  all: {
    color: '#fffaf0',
    fontFamily: fonts.black,
    fontSize: 12,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 1,
  },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 8, borderRadius: 9, overflow: 'hidden' },
  who: { flexDirection: 'row' },
  chaos: { fontFamily: fonts.title, fontSize: 22, minHeight: 30, marginTop: 16 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  note: { fontFamily: fonts.bold, fontSize: 14, marginTop: 12 },
});
