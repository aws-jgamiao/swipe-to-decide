import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { Confetti } from './src/components/Confetti';
import { deckItems, type DeckKey, type Item } from './src/decks';
import { botVotes, rank, shuffle, type Player, type Ranked, type Vote } from './src/game';
import { HandoffScreen } from './src/screens/HandoffScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { SetupScreen } from './src/screens/SetupScreen';
import { loadSetup, saveSetup } from './src/storage';
import { fonts, useTheme } from './src/theme';

type Phase = 'setup' | 'handoff' | 'play' | 'result';

export default function App() {
  const [fontsLoaded] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const t = useTheme();

  // Setup, remembered between visits.
  const [loaded, setLoaded] = useState(false);
  const [deck, setDeck] = useState<DeckKey>('lunch');
  const [custom, setCustom] = useState('');
  const [names, setNames] = useState<string[]>(['You', 'Mia', 'Paolo']);
  const [error, setError] = useState('');

  // The round in progress.
  const [phase, setPhase] = useState<Phase>('setup');
  const [items, setItems] = useState<Item[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [votes, setVotes] = useState<Vote[][]>([]);
  const [turn, setTurn] = useState(0);
  const [order, setOrder] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [ranked, setRanked] = useState<Ranked[]>([]);
  const [burst, setBurst] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);

  // Each new screen starts at the top.
  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [phase, turn]);

  useEffect(() => {
    loadSetup().then((s) => {
      if (s.deck) setDeck(s.deck);
      if (typeof s.custom === 'string') setCustom(s.custom);
      if (Array.isArray(s.names)) setNames(s.names);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveSetup({ deck, names, custom });
  }, [loaded, deck, names, custom]);

  const setupItems = useMemo(() => deckItems(deck, custom), [deck, custom]);

  const begin = (roundItems: Item[], roundPlayers: Player[]) => {
    const v = roundPlayers.map((p) => (p.bot ? botVotes(roundItems.length) : roundItems.map((): Vote => 0)));
    setItems(roundItems);
    setPlayers(roundPlayers);
    setVotes(v);
    advance(0, roundItems, roundPlayers, v);
  };

  /** Move to the next human player, or to the results when everyone has swiped. */
  const advance = (from: number, its: Item[], ps: Player[], vs: Vote[][]) => {
    let next = from;
    while (next < ps.length && ps[next].bot) next++;
    if (next >= ps.length) {
      const r = rank(its, ps, vs);
      setRanked(r);
      setPhase('result');
      if (r[0].all) setBurst((b) => b + 1);
      return;
    }
    setTurn(next);
    setOrder(shuffle(its.map((_, i) => i)));
    setIdx(0);
    setPhase(ps.filter((p) => !p.bot).length === 1 ? 'play' : 'handoff');
  };

  const onVote = (v: Vote) => {
    const nextVotes = votes.map((row) => row.slice());
    nextVotes[turn][order[idx]] = v;
    setVotes(nextVotes);
    if (idx + 1 >= items.length) advance(turn + 1, items, players, nextVotes);
    else setIdx(idx + 1);
  };

  const start = (solo: boolean) => {
    if (setupItems.length < 2) return setError('Add at least two options to your custom deck.');
    if (!solo && names.length < 2) return setError('Add at least two people, or try solo with bots.');
    setError('');
    const ps: Player[] = solo
      ? [
          { name: names[0] || 'You', id: 0, bot: false },
          { name: 'Bea (bot)', id: 1, bot: true },
          { name: 'Rico (bot)', id: 2, bot: true },
        ]
      : names.map((name, id) => ({ name, id, bot: false }));
    begin(setupItems, ps);
  };

  if (!fontsLoaded || !loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const humans = players.filter((p) => !p.bot);
  const firstHuman = humans[0];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.root, { backgroundColor: t.bg }]}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <ScrollView
          ref={scroller}
          contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" scrollEnabled={phase !== 'play'}>
          <View style={styles.header}>
            <Logo />
            <Text style={[styles.h1, { color: t.ink }]}>Swipe to Decide</Text>
          </View>
          <Text style={[styles.tagline, { color: t.muted }]}>Everyone swipes. The first thing you all like wins.</Text>

          <View style={styles.main}>
            {phase === 'setup' && (
              <SetupScreen
                deck={deck}
                onDeck={setDeck}
                custom={custom}
                onCustom={setCustom}
                names={names}
                onNames={setNames}
                items={setupItems}
                error={error}
                onStart={() => start(false)}
                onSolo={() => start(true)}
              />
            )}
            {phase === 'handoff' && (
              <HandoffScreen
                player={players[turn]}
                previous={humans[humans.indexOf(players[turn]) - 1]}
                first={players[turn] === firstHuman}
                onGo={() => setPhase('play')}
              />
            )}
            {phase === 'play' && (
              <PlayScreen
                player={players[turn]}
                cards={order.map((i) => items[i])}
                index={idx}
                turnKey={`t${turn}`}
                onVote={onVote}
              />
            )}
            {phase === 'result' && (
              <ResultScreen
                ranked={ranked}
                players={players}
                onAgain={() => setPhase('setup')}
                onRematch={() => begin(ranked.slice(0, 3).map((r) => r.item), players)}
                onCelebrate={() => setBurst((b) => b + 1)}
              />
            )}
          </View>
        </ScrollView>
        <Confetti burst={phase === 'result' ? burst : 0} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Logo() {
  return (
    <Svg width={38} height={38} viewBox="0 0 40 40">
      <Rect x={6} y={5} width={22} height={30} rx={5} fill="#2b1740" transform="rotate(-10 17 20)" />
      <Rect x={12} y={5} width={22} height={30} rx={5} fill="#ff4f5e" transform="rotate(8 23 20)" />
      <Path d="M23 24.5l-4.2-4a2.6 2.6 0 0 1 4.2-3 2.6 2.6 0 0 1 4.2 3z" fill="#fffaf0" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, width: '100%', maxWidth: 1100, alignSelf: 'center', padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  h1: { fontFamily: fonts.title, fontSize: 30 },
  tagline: { fontFamily: fonts.bold, fontSize: 15, marginTop: 4 },
  main: { flex: 1, marginTop: 24 },
});
