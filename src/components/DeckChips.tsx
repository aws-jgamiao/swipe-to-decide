import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DECKS, type DeckKey } from '../decks';
import { fonts, useTheme } from '../theme';
import { Glyph } from './Glyph';

export function DeckChips({ value, onChange }: { value: DeckKey; onChange: (d: DeckKey) => void }) {
  const t = useTheme();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {(Object.keys(DECKS) as DeckKey[]).map((k) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(k)}
            style={[styles.chip, { borderColor: t.ink }, on && { backgroundColor: t.ink }]}
          >
            <Glyph name={DECKS[k].icon} size={22} color={on ? t.bg : t.ink} strokeWidth={8} />
            <Text style={[styles.chipText, { color: on ? t.bg : t.ink }]}>{DECKS[k].label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Two-way switch, e.g. Pass the phone / Live room. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: t.soft }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segBtn, on && { backgroundColor: t.ink }]}
          >
            <Text style={[styles.chipText, { color: on ? t.bg : t.ink }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 2.5,
  },
  chipText: { fontFamily: fonts.black, fontSize: 16 },
  seg: { flexDirection: 'row', borderRadius: 999, padding: 4, alignSelf: 'flex-start', marginBottom: 22 },
  segBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
