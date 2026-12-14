import { useEffect, useMemo, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { DeckChips } from '../components/DeckChips';
import { Avatar, Button } from '../components/ui';
import { WEB_URL } from '../config';
import { DECKS, deckItems, type DeckKey, type Item } from '../decks';
import { rank, shuffle, type Player, type Vote } from '../game';
import type { Member } from '../live/transport';
import { useRoom } from '../live/useRoom';
import { fonts, useTheme } from '../theme';
import { PlayScreen } from './PlayScreen';
import { ResultScreen } from './ResultScreen';

export type LiveSession = { code: string; host: boolean; me: Member; deck: DeckKey };

type Props = {
  session: LiveSession;
  custom: string;
  onExit: () => void;
  onCelebrate: () => void;
  /** Lets the app lock page scrolling while cards are being dragged. */
  onSwiping: (on: boolean) => void;
};

type Mine = { round: number; order: number[]; idx: number; votes: Vote[]; sent: boolean };

export function LiveGame({ session, custom, onExit, onCelebrate, onSwiping }: Props) {
  const t = useTheme();
  const { code, host, me } = session;
  const [deckKey, setDeckKey] = useState<DeckKey>(session.deck);
  const [deck] = useState(() => ({ label: DECKS[session.deck].label, items: deckItems(session.deck, custom) }));
  const room = useRoom({ code, me, host, deck });
  const s = room.state;

  // This phone's own pass through the cards, reset whenever a new round starts.
  const [mine, setMine] = useState<Mine | null>(null);
  const inRound = !!s && s.phase === 'swiping' && s.players.some((p) => p.id === me.id);
  if (s && inRound && mine?.round !== s.round) {
    setMine({ round: s.round, order: shuffle(s.items.map((_, i) => i)), idx: 0, votes: s.items.map((): Vote => 0), sent: false });
  }

  const swiping = inRound && !!mine && mine.round === s?.round && !mine.sent && !s?.done.includes(me.id);
  useEffect(() => {
    onSwiping(swiping);
    return () => onSwiping(false);
  }, [swiping, onSwiping]);

  // Confetti once per round when there's a match.
  const players: Player[] = useMemo(
    () => (s ? s.players.filter((p) => s.votes[p.id]).map((p, i) => ({ name: p.name, id: i, bot: false })) : []),
    [s],
  );
  const ranked = useMemo(() => {
    if (!s || s.phase !== 'results' || players.length === 0) return [];
    const withVotes = s.players.filter((p) => s.votes[p.id]);
    return rank(s.items, players, withVotes.map((p) => s.votes[p.id]));
  }, [s, players]);
  const matchRound = s?.phase === 'results' && ranked[0]?.all ? s.round : 0;
  useEffect(() => {
    if (matchRound) onCelebrate();
  }, [matchRound, onCelebrate]);

  const vote = (v: Vote) => {
    if (!mine || !s) return;
    const votes = mine.votes.slice();
    votes[mine.order[mine.idx]] = v;
    const idx = mine.idx + 1;
    const done = idx >= s.items.length;
    setMine({ ...mine, votes, idx: done ? mine.idx : idx, sent: done });
    if (done) room.submitVotes(votes);
  };

  const pickDeck = (k: DeckKey) => {
    setDeckKey(k);
    room.setDeck(DECKS[k].label, deckItems(k, custom));
  };

  const hostName = s?.players.find((p) => p.id === s.hostId)?.name ?? room.members.find((m) => m.id === s?.hostId)?.name ?? 'the host';

  // Connection problems and the room not existing.
  if (room.status === 'not-found' || room.status === 'error' || room.status === 'host-left') {
    const msg = {
      'not-found': [`No room called ${code}`, 'Check the code with whoever made the room. Rooms close when the host leaves.'],
      error: ["Couldn't reach the live server", 'Check your connection and try again.'],
      'host-left': ['The host left the room', 'Make a new room, or join another one.'],
    }[room.status];
    return <Notice title={msg[0]} body={msg[1]} action="Back" onAction={onExit} />;
  }
  if (!s) return <Notice title={`Joining ${code}…`} body="Looking for the room." action="Cancel" onAction={onExit} />;

  if (s.phase === 'lobby') {
    return (
      <Lobby
        code={code}
        host={host}
        hostId={s.hostId}
        hostName={hostName}
        members={room.members}
        items={s.items}
        deckLabel={s.deckLabel}
        deckKey={deckKey}
        onDeck={pickDeck}
        onStart={() => room.startRound()}
        onLeave={onExit}
      />
    );
  }

  if (s.phase === 'swiping') {
    if (!inRound) {
      return <Notice title="A round is in progress" body="You'll be in the next one. Hang tight." action="Leave room" onAction={onExit} />;
    }
    if (swiping && mine) {
      return (
        <PlayScreen
          player={{ name: me.name, id: 0, bot: false }}
          cards={mine.order.map((i) => s.items[i])}
          index={mine.idx}
          turnKey={`r${s.round}`}
          onVote={vote}
        />
      );
    }
    const online = new Set(room.members.map((m) => m.id));
    const waiting = s.players.filter((p) => !s.done.includes(p.id) && online.has(p.id));
    return (
      <View style={styles.center}>
        <Text style={[styles.big, { color: t.ink }]} accessibilityRole="header">
          You&apos;re done!
        </Text>
        <Text style={[styles.body, { color: t.muted }]}>
          {waiting.length ? `Waiting for ${waiting.map((p) => p.name).join(', ')}…` : 'Counting the votes…'}
        </Text>
        <View style={styles.people}>
          {s.players.map((p, i) => (
            <Person key={p.id} member={p} index={i} note={s.done.includes(p.id) ? 'done' : online.has(p.id) ? 'swiping' : 'left'} />
          ))}
        </View>
        {host && s.done.length >= 2 && waiting.length > 0 && (
          <Button label="Show results now" variant="ghost" onPress={room.showResultsNow} />
        )}
      </View>
    );
  }

  return (
    <ResultScreen
      ranked={ranked}
      players={players}
      onAgain={room.backToLobby}
      onRematch={() => room.startRound(ranked.slice(0, 3).map((r) => r.item), s.deckLabel)}
      onCelebrate={onCelebrate}
      chaosFrom={s.chaos}
      onChaos={() => room.chaosPick(Math.min(3, ranked.length))}
      waitingText={host ? undefined : `Waiting for ${hostName} to start the next round.`}
    />
  );
}

function Lobby(p: {
  code: string;
  host: boolean;
  hostId: string;
  hostName: string;
  members: Member[];
  items: Item[];
  deckLabel: string;
  deckKey: DeckKey;
  onDeck: (k: DeckKey) => void;
  onStart: () => void;
  onLeave: () => void;
}) {
  const t = useTheme();
  const [copied, setCopied] = useState(false);
  const link = `${WEB_URL}#${p.code}`;

  const share = async () => {
    try {
      if (Platform.OS === 'web') {
        const here = typeof location !== 'undefined' ? `${location.origin}${location.pathname}${location.search}#${p.code}` : link;
        await navigator.clipboard.writeText(here);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        await Share.share({ message: `Join my Swipe to Decide room: ${p.code}\n${link}` });
      }
    } catch {
      // Sharing was cancelled or blocked; the code is on screen anyway.
    }
  };

  const enough = p.members.length >= 2;
  return (
    <View style={styles.lobby}>
      <Text style={[styles.label, { color: t.muted }]}>Room code</Text>
      <Text style={[styles.code, { color: t.ink }]} accessibilityLabel={`Room code ${p.code.split('').join(' ')}`}>
        {p.code}
      </Text>
      <View style={styles.row}>
        <Button label={copied ? 'Link copied' : Platform.OS === 'web' ? 'Copy invite link' : 'Share invite'} onPress={share} />
        <Button label="Leave" variant="ghost" onPress={p.onLeave} />
      </View>

      <Text style={[styles.h3, { color: t.ink }]}>In the room ({p.members.length})</Text>
      <View style={[styles.people, styles.left]}>
        {p.members.map((m, i) => (
          <Person key={m.id} member={m} index={i} note={m.id === p.hostId ? 'host' : undefined} />
        ))}
      </View>

      <Text style={[styles.h3, { color: t.ink }]}>
        Deciding: {p.deckLabel} · {p.items.length} options
      </Text>
      {p.host ? (
        <>
          <DeckChips value={p.deckKey} onChange={p.onDeck} />
          <View style={[styles.row, { marginTop: 22 }]}>
            <Button label="Start round" onPress={p.onStart} disabled={!enough || p.items.length < 2} />
          </View>
          <Text style={[styles.body, { color: t.muted, marginTop: 10 }]}>
            {enough ? 'Everyone in the room swipes at the same time.' : 'Waiting for at least one more person to join.'}
          </Text>
        </>
      ) : (
        <Text style={[styles.body, { color: t.muted }]}>Waiting for {p.hostName} to start the round.</Text>
      )}
    </View>
  );
}

function Person({ member, index, note }: { member: Member; index: number; note?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.person, { backgroundColor: t.card }]}>
      <Avatar player={{ name: member.name, id: index, bot: false }} />
      <Text style={[styles.personName, { color: t.ink }]}>{member.name}</Text>
      {note ? <Text style={[styles.note, { color: note === 'done' ? t.coral : t.muted }]}>{note}</Text> : null}
    </View>
  );
}

function Notice({ title, body, action, onAction }: { title: string; body: string; action: string; onAction: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.center}>
      <Text style={[styles.big, { color: t.ink }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[styles.body, { color: t.muted }]}>{body}</Text>
      <Button label={action} variant="ghost" onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { minHeight: 460, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 12 },
  big: { fontFamily: fonts.title, fontSize: 40, lineHeight: 44, textAlign: 'center' },
  body: { fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' },
  lobby: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  label: { fontFamily: fonts.black, fontSize: 15 },
  code: { fontFamily: fonts.title, fontSize: 72, lineHeight: 80, letterSpacing: 10, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  h3: { fontFamily: fonts.title, fontSize: 20, marginTop: 28, marginBottom: 10 },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  left: { justifyContent: 'flex-start' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingLeft: 6, paddingRight: 14, paddingVertical: 4 },
  personName: { fontFamily: fonts.black, fontSize: 16 },
  note: { fontFamily: fonts.bold, fontSize: 13 },
});
