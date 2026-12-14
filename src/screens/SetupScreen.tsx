import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { DeckChips, Segmented } from '../components/DeckChips';
import { CardStack } from '../components/SwipeDeck';
import { Avatar, Button } from '../components/ui';
import { CARD_COLORS, type DeckKey, type Item } from '../decks';
import { cleanCode } from '../live/transport';
import { fonts, useTheme } from '../theme';

export const MAX_PLAYERS = 8;

export type Mode = 'local' | 'live';

type Props = {
  mode: Mode;
  onMode: (m: Mode) => void;
  deck: DeckKey;
  onDeck: (d: DeckKey) => void;
  custom: string;
  onCustom: (s: string) => void;
  names: string[];
  onNames: (n: string[]) => void;
  myName: string;
  onMyName: (s: string) => void;
  joinCode: string;
  onJoinCode: (s: string) => void;
  items: Item[];
  error: string;
  onStart: () => void;
  onSolo: () => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
};

export function SetupScreen(p: Props) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const wide = width >= 820;
  const [draft, setDraft] = useState('');
  const live = p.mode === 'live';

  const preview: Item[] = p.items.length
    ? p.items
    : [{ name: 'Your options here', glyph: 'spark', tags: ['One per line'], color: CARD_COLORS[3] }];

  const add = () => {
    const name = draft.trim();
    if (!name || p.names.length >= MAX_PLAYERS) return;
    p.onNames([...p.names, name]);
    setDraft('');
  };

  const inputStyle = [styles.input, { borderColor: t.ink, backgroundColor: t.card, color: t.ink }];

  return (
    <View style={[styles.wrap, wide && styles.row]}>
      <View style={wide ? styles.col : styles.previewNarrow}>
        <CardStack
          cards={preview}
          height={Math.max(280, Math.min(wide ? 470 : 360, height * 0.48))}
          label={p.items.length ? `${p.items.length} options` : undefined}
        />
      </View>

      <View style={wide && styles.col}>
        <Segmented
          value={p.mode}
          onChange={p.onMode}
          options={[
            { value: 'local', label: 'Pass the phone' },
            { value: 'live', label: 'Live room' },
          ]}
        />
        <Text style={[styles.h2, { color: t.ink }]} accessibilityRole="header">
          What are we deciding?
        </Text>
        <DeckChips value={p.deck} onChange={p.onDeck} />

        {p.deck === 'custom' && (
          <TextInput
            value={p.custom}
            onChangeText={p.onCustom}
            multiline
            placeholder={'One option per line, e.g.\nLechon kawali\nSushi\nPancit'}
            placeholderTextColor={t.muted}
            accessibilityLabel="Custom options, one per line"
            style={[inputStyle, styles.area]}
          />
        )}

        {live ? (
          <>
            <Text style={[styles.h3, { color: t.ink }]}>Your name</Text>
            <TextInput
              value={p.myName}
              onChangeText={p.onMyName}
              maxLength={14}
              placeholder="So friends know it's you"
              placeholderTextColor={t.muted}
              accessibilityLabel="Your name"
              style={[inputStyle, styles.nameInput]}
            />
            <View style={styles.go}>
              <Button label="Create a room" onPress={p.onCreateRoom} />
            </View>
            <Text style={[styles.h3, { color: t.ink }]}>Got a code?</Text>
            <View style={styles.add}>
              <TextInput
                value={p.joinCode}
                onChangeText={(s) => p.onJoinCode(cleanCode(s))}
                onSubmitEditing={p.onJoinRoom}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="ABCD"
                placeholderTextColor={t.muted}
                accessibilityLabel="Room code"
                style={[inputStyle, styles.pill, styles.code]}
              />
              <Button label="Join" variant="ghost" onPress={p.onJoinRoom} />
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.h3, { color: t.ink }]}>Who&apos;s in?</Text>
            <View style={styles.people}>
              {p.names.map((n, i) => (
                <View key={`${n}-${i}`} style={[styles.person, { backgroundColor: t.card }]}>
                  <Avatar player={{ name: n, id: i, bot: false }} />
                  <Text style={[styles.personName, { color: t.ink }]}>{n}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${n}`}
                    onPress={() => p.onNames(p.names.filter((_, j) => j !== i))}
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
                placeholder={p.names.length >= MAX_PLAYERS ? 'Group is full' : 'Add a name'}
                placeholderTextColor={t.muted}
                editable={p.names.length < MAX_PLAYERS}
                returnKeyType="done"
                accessibilityLabel="Player name"
                style={[inputStyle, styles.pill]}
              />
              <Button label="Add" variant="ghost" onPress={add} />
            </View>
            <View style={styles.go}>
              <Button label="Start swiping" onPress={p.onStart} />
              <Button label="Try solo with 2 bots" variant="ghost" onPress={p.onSolo} />
            </View>
          </>
        )}

        <Text style={[styles.note, { color: p.error ? t.coral : t.muted }]} accessibilityLiveRegion="polite">
          {p.error ||
            (live
              ? 'Everyone swipes on their own phone. Share the room code or link.'
              : 'Pass-and-play: one phone goes around the group.') + ' Places and prices are sample content.'}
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
  h2: { fontFamily: fonts.title, fontSize: 38, lineHeight: 40, marginBottom: 18 },
  h3: { fontFamily: fonts.title, fontSize: 20, marginTop: 24, marginBottom: 10 },
  input: { fontFamily: fonts.body, fontSize: 16, borderWidth: 2.5, paddingHorizontal: 14, paddingVertical: 10 },
  area: { minHeight: 130, borderRadius: 16, marginTop: 12, textAlignVertical: 'top' },
  pill: { flex: 1, borderRadius: 999, minHeight: 48 },
  nameInput: { borderRadius: 999, minHeight: 48, maxWidth: 360 },
  code: { fontFamily: fonts.title, fontSize: 20, letterSpacing: 4, maxWidth: 200 },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingLeft: 6, paddingVertical: 4, paddingRight: 4 },
  personName: { fontFamily: fonts.black, fontSize: 16 },
  remove: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 22, lineHeight: 24 },
  add: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  go: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 22 },
  note: { fontFamily: fonts.bold, fontSize: 14, marginTop: 14 },
});
