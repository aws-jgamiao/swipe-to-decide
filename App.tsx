import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Confetti } from './src/components/Confetti';
import { deckItems, type DeckKey, type Item } from './src/decks';
import { botVotes, rank, shuffle, type Player, type Ranked, type Vote } from './src/game';
import { cleanCode, newId, newRoomCode } from './src/live/transport';
import { HandoffScreen } from './src/screens/HandoffScreen';
import { LiveGame, type LiveSession } from './src/screens/LiveGame';
import { PlayScreen } from './src/screens/PlayScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { SetupScreen, type Mode } from './src/screens/SetupScreen';
import { loadSetup, saveSetup, webTabId } from './src/storage';
import { fonts, useTheme } from './src/theme';

type Phase = 'setup' | 'handoff' | 'play' | 'result';

const wordmark = require('./assets/brand/wordmark.png');
const mark = require('./assets/brand/mark.png');

/** A room code in the web address (…/swipe-to-decide/#ABCD) opens the join form. */
function codeFromUrl(): string {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return '';
  const c = cleanCode(location.hash.slice(1));
  return c.length === 4 ? c : '';
}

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
  const [mode, setMode] = useState<Mode>('local');
  const [deck, setDeck] = useState<DeckKey>('lunch');
  const [custom, setCustom] = useState('');
  const [names, setNames] = useState<string[]>(['You', 'Mia', 'Paolo']);
  const [myName, setMyName] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  // Pass-the-phone round.
  const [phase, setPhase] = useState<Phase>('setup');
  const [items, setItems] = useState<Item[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [votes, setVotes] = useState<Vote[][]>([]);
  const [turn, setTurn] = useState(0);
  const [order, setOrder] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [ranked, setRanked] = useState<Ranked[]>([]);

  // Live room.
  const [live, setLive] = useState<LiveSession | null>(null);
  const [liveSwiping, setLiveSwiping] = useState(false);

  const [burst, setBurst] = useState(0);
  const celebrate = useCallback(() => setBurst((b) => b + 1), []);
  const scroller = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    loadSetup().then((s) => {
      if (s.deck) setDeck(s.deck);
      if (typeof s.custom === 'string') setCustom(s.custom);
      if (Array.isArray(s.names)) setNames(s.names);
      if (s.mode) setMode(s.mode);
      if (typeof s.myName === 'string') setMyName(s.myName);
      setPlayerId(webTabId() ?? s.playerId ?? newId());
      const code = codeFromUrl();
      if (code) {
        setMode('live');
        setJoinCode(code);
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveSetup({ deck, names, custom, mode, myName, playerId });
  }, [loaded, deck, names, custom, mode, myName, playerId]);

  // Each new screen starts at the top.
  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [phase, turn, live]);

  // Keep the room code in the web address so it can be copied or reloaded.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof history === 'undefined' || !loaded) return;
    const want = live ? `#${live.code}` : '';
    if (location.hash !== want) history.replaceState(null, '', `${location.pathname}${location.search}${want}`);
  }, [live, loaded]);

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
      if (r[0].all) celebrate();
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

  const enterRoom = (host: boolean) => {
    const name = myName.trim();
    if (!name) return setError('Add your name first, so your friends know who you are.');
    if (host && setupItems.length < 2) return setError('Add at least two options to your custom deck.');
    const code = host ? newRoomCode() : joinCode;
    if (!host && code.length !== 4) return setError('Room codes are 4 letters.');
    setError('');
    setLive({ code, host, me: { id: playerId, name }, deck });
  };

  if (!fontsLoaded || !loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const humans = players.filter((p) => !p.bot);
  const firstHuman = humans[0];
  const locked = live ? liveSwiping : phase === 'play';

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.root, { backgroundColor: t.bg }]}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <ScrollView
          ref={scroller}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={!locked}
        >
          <View style={styles.header} accessibilityRole="header" accessibilityLabel="Swipe to Decide">
            {t.dark ? (
              <>
                <Image source={mark} style={styles.mark} resizeMode="contain" />
                <Text style={[styles.h1, { color: t.ink }]}>Swipe to Decide</Text>
              </>
            ) : (
              <Image source={wordmark} style={styles.wordmark} resizeMode="contain" />
            )}
          </View>
          <Text style={[styles.tagline, { color: t.muted }]}>Everyone swipes. The first thing you all like wins.</Text>

          <View style={styles.main}>
            {live ? (
              <LiveGame
                key={live.code}
                session={live}
                custom={custom}
                onExit={() => {
                  setLive(null);
                  setLiveSwiping(false);
                }}
                onCelebrate={celebrate}
                onSwiping={setLiveSwiping}
              />
            ) : (
              <>
                {phase === 'setup' && (
                  <SetupScreen
                    mode={mode}
                    onMode={(m) => {
                      setMode(m);
                      setError('');
                    }}
                    deck={deck}
                    onDeck={setDeck}
                    custom={custom}
                    onCustom={setCustom}
                    names={names}
                    onNames={setNames}
                    myName={myName}
                    onMyName={setMyName}
                    joinCode={joinCode}
                    onJoinCode={setJoinCode}
                    items={setupItems}
                    error={error}
                    onStart={() => start(false)}
                    onSolo={() => start(true)}
                    onCreateRoom={() => enterRoom(true)}
                    onJoinRoom={() => enterRoom(false)}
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
                    onCelebrate={celebrate}
                  />
                )}
              </>
            )}
          </View>
        </ScrollView>
        <Confetti burst={burst} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, width: '100%', maxWidth: 1100, alignSelf: 'center', padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wordmark: { width: 270, height: 90, marginLeft: -6 },
  mark: { width: 46, height: 46 },
  h1: { fontFamily: fonts.title, fontSize: 30 },
  tagline: { fontFamily: fonts.bold, fontSize: 15, marginTop: 4 },
  main: { flex: 1, marginTop: 24 },
});
