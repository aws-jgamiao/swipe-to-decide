import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { CardStack } from '../components/SwipeDeck';
import { Glyph } from '../components/Glyph';
import { Avatar, Button } from '../components/ui';
import { CARD_COLORS, DECKS, type DeckKey, type Item } from '../decks';
import { fonts, useTheme } from '../theme';

export const MAX_PLAYERS = 8;

type Props = {
  deck: DeckKey;
  onDeck: (d: DeckKey) => void;
  custom: string;
  onCustom: (s: string) => void;
  names: string[];
  onNames: (n: string[]) => void;
  items: Item[];
  error: string;
  onStart: () => void;
  onSolo: () => void;
};

export function SetupScreen({ deck, onDeck, custom, onCustom, names, onNames, items, error, onStart, onSolo }: Props) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const wide = width >= 820;
  const [draft, setDraft] = useState('');

  const preview: Item[] = items.length
    ? items
    : [{ name: 'Your options here', glyph: 'spark', tags: ['One per line'], color: CARD_COLORS[3] }];

  const add = () => {
    const name = draft.trim();
    if (!name || names.length >= MAX_PLAYERS) return;
    onNames([...names, name]);
    setDraft('');
  };

  return (
    <View style={[styles.wrap, wide && styles.row]}>
      <View style={wide ? styles.col : styles.previewNarrow}>
        <CardStack
          cards={preview}
          height={Math.max(280, Math.min(wide ? 470 : 360, height * 0.48))}
          label={items.length ? `${items.length} options` : undefined}
        />
      </View>

      <View style={[wide && styles.col, styles.form]}>
        <Text style={[styles.h2, { color: t.ink }]} accessibilityRole="header">
          What are we deciding?
        </Text>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {(Object.keys(DECKS) as DeckKey[]).map((k) => {
            const on = k === deck;
            return (
              <Pressable
                key={k}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => onDeck(k)}
                style={[styles.chip, { borderColor: t.ink }, on && { backgroundColor: t.ink }]}
              >
                <Glyph name={DECKS[k].icon} size={22} color={on ? t.bg : t.ink} strokeWidth={8} />
                <Text style={[styles.chipText, { color: on ? t.bg : t.ink }]}>{DECKS[k].label}</Text>
              </Pressable>
            );
          })}
        </View>

        {deck === 'custom' && (
          <TextInput
            value={custom}
            onChangeText={onCustom}
            multiline
            placeholder={'One option per line, e.g.\nLechon kawali\nSushi\nPancit'}
            placeholderTextColor={t.muted}
            accessibilityLabel="Custom options, one per line"
            style={[styles.input, styles.area, { borderColor: t.ink, backgroundColor: t.card, color: t.ink }]}
          />
        )}

        <Text style={[styles.h3, { color: t.ink }]}>Who&apos;s in?</Text>
        <View style={styles.people}>
          {names.map((n, i) => (
            <View key={`${n}-${i}`} style={[styles.person, { backgroundColor: t.card }]}>
              <Avatar player={{ name: n, id: i, bot: false }} />
              <Text style={[styles.personName, { color: t.ink }]}>{n}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${n}`}
                onPress={() => onNames(names.filter((_, j) => j !== i))}
                style={styles.remove}
                hitSlop={6}
              >
                <Text style={[styles.removeText, { color: t.ink }]}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
        <View style={styles.add}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={add}
            maxLength={14}
            placeholder={names.length >= MAX_PLAYERS ? 'Group is full' : 'Add a name'}
            placeholderTextColor={t.muted}
            editable={names.length < MAX_PLAYERS}
            returnKeyType="done"
            accessibilityLabel="Player name"
            style={[styles.input, styles.pill, { borderColor: t.ink, backgroundColor: t.card, color: t.ink }]}
          />
          <Button label="Add" variant="ghost" onPress={add} />
        </View>

        <View style={styles.go}>
          <Button label="Start swiping" onPress={onStart} />
          <Button label="Try solo with 2 bots" variant="ghost" onPress={onSolo} />
        </View>
        <Text style={[styles.note, { color: error ? t.coral : t.muted }]} accessibilityLiveRegion="polite">
          {error || 'Pass-and-play: one phone goes around the group. Places and prices are sample content.'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 32 },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1 },
  previewNarrow: { paddingBottom: 20 },
  form: { gap: 0 },
  h2: { fontFamily: fonts.title, fontSize: 38, lineHeight: 40, marginBottom: 18 },
  h3: { fontFamily: fonts.title, fontSize: 20, marginTop: 24, marginBottom: 10 },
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
  input: { fontFamily: fonts.body, fontSize: 16, borderWidth: 2.5, paddingHorizontal: 14, paddingVertical: 10 },
  area: { minHeight: 130, borderRadius: 16, marginTop: 12, textAlignVertical: 'top' },
  pill: { flex: 1, borderRadius: 999, minHeight: 48 },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingLeft: 6, paddingVertical: 4, paddingRight: 4 },
  personName: { fontFamily: fonts.black, fontSize: 16 },
  remove: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 22, lineHeight: 24 },
  add: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  go: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 26 },
  note: { fontFamily: fonts.bold, fontSize: 14, marginTop: 12 },
});
