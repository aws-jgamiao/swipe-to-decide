import { Animated, StyleSheet, Text, View } from 'react-native';
import type { Item } from '../decks';
import { fonts, useTheme } from '../theme';
import { Glyph } from './Glyph';

type Stamps = {
  yes: Animated.AnimatedInterpolation<number>;
  no: Animated.AnimatedInterpolation<number>;
  must: Animated.AnimatedInterpolation<number>;
};

type Props = {
  item: Item;
  /** Small badge on the picture, e.g. "Winner". */
  label?: string;
  stamps?: Stamps;
};

export function Card({ item, label, stamps }: Props) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.card }]}>
      <View style={[styles.art, { backgroundColor: item.color }]}>
        <Glyph name={item.glyph} size={150} color="#fffaf0" />
        {label ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{label}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: t.ink }]} numberOfLines={2}>
          {item.name}
        </Text>
        {item.tags.length > 0 && (
          <View style={styles.tags}>
            {item.tags.map((tag) => (
              <Text key={tag} style={[styles.tag, { backgroundColor: t.soft, color: t.ink }]}>
                {tag}
              </Text>
            ))}
          </View>
        )}
      </View>
      {stamps && (
        <>
          <Animated.Text style={[styles.stamp, styles.yes, { opacity: stamps.yes, color: t.coral, borderColor: t.coral }]}>
            Yes!
          </Animated.Text>
          <Animated.Text style={[styles.stamp, styles.no, { opacity: stamps.no }]}>Nope</Animated.Text>
          <Animated.Text style={[styles.stamp, styles.must, { opacity: stamps.must, color: t.blue, borderColor: t.blue }]}>
            Must!
          </Animated.Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#2b1740',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    left: 16,
    bottom: 14,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { color: '#fffaf0', fontFamily: fonts.black, fontSize: 14 },
  info: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  name: { fontFamily: fonts.title, fontSize: 28, lineHeight: 30 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: {
    fontFamily: fonts.bold,
    fontSize: 14,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 11,
    paddingVertical: 3,
  },
  stamp: {
    position: 'absolute',
    top: 22,
    fontFamily: fonts.title,
    fontSize: 30,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderWidth: 4,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,250,240,0.92)',
  },
  yes: { left: 18, transform: [{ rotate: '-14deg' }] },
  no: { right: 18, color: '#2b1740', borderColor: '#2b1740', transform: [{ rotate: '14deg' }] },
  must: { alignSelf: 'center', top: '38%', transform: [{ rotate: '-6deg' }] },
});
