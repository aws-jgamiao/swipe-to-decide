import { useCallback, useEffect, useRef, useState } from 'react';
import type { Item } from '../decks';
import type { Vote } from '../game';
import { connectRoom, type Connection, type LinkStatus, type Member } from './transport';

export type RoomPhase = 'lobby' | 'swiping' | 'results';

/** The room as the host sees it. The host is the only writer; everyone else mirrors it. */
export type RoomState = {
  code: string;
  hostId: string;
  phase: RoomPhase;
  round: number;
  deckLabel: string;
  items: Item[];
  /** Who is in the current round (snapshot when it started). */
  players: Member[];
  /** Ids that have finished swiping this round. */
  done: string[];
  /** Filled in only once results are shown, so nobody sees picks early. */
  votes: Record<string, Vote[]>;
  /** Host's chaos pick: position in the ranked list, bumped seq to replay. */
  chaos: { pos: number; seq: number } | null;
};

export type RoomStatus = LinkStatus | 'not-found' | 'host-left';

type Options = {
  code: string;
  me: Member;
  host: boolean;
  /** Host only: what to swipe on. */
  deck?: { label: string; items: Item[] };
};

const HELLO_EVERY = 1500;
const NOT_FOUND_AFTER = 8000;
const RESEND_VOTES_EVERY = 2500;

export function useRoom({ code, me, host, deck }: Options) {
  const [status, setStatus] = useState<RoomStatus>('connecting');
  const [members, setMembers] = useState<Member[]>([me]);
  const [state, setState] = useState<RoomState | null>(() =>
    host
      ? {
          code,
          hostId: me.id,
          phase: 'lobby',
          round: 0,
          deckLabel: deck?.label ?? '',
          items: deck?.items ?? [],
          players: [],
          done: [],
          votes: {},
          chaos: null,
        }
      : null,
  );

  const conn = useRef<Connection | null>(null);
  const stateRef = useRef(state);
  const membersRef = useRef(members);
  const secretVotes = useRef<Record<string, Vote[]>>({});
  const pendingVotes = useRef<{ round: number; votes: Vote[] } | null>(null);
  const sawHost = useRef(false);

  /** Host: change the state, check whether the round is over, and tell everyone. */
  const commit = useCallback(
    (next: RoomState) => {
      let s = next;
      if (s.phase === 'swiping') {
        const online = new Set(membersRef.current.map((m) => m.id));
        const waiting = s.players.filter((p) => online.has(p.id) && !s.done.includes(p.id));
        if (waiting.length === 0 && s.done.length > 0) s = finish(s, secretVotes.current);
      }
      stateRef.current = s;
      setState(s);
      conn.current?.send('state', s);
    },
    [],
  );

  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setInterval>[] = [];

    const c = connectRoom(code, me, {
      onStatus: (st) => alive && setStatus((prev) => (prev === 'not-found' || prev === 'host-left' ? prev : st)),
      onMembers: (list) => {
        if (!alive) return;
        membersRef.current = list;
        setMembers(list);
        const s = stateRef.current;
        if (host) {
          if (s) commit(s); // someone leaving can end a round
        } else if (s) {
          if (list.some((m) => m.id === s.hostId)) sawHost.current = true;
          else if (sawHost.current) setStatus('host-left');
        }
      },
      onEvent: (event, payload) => {
        if (!alive) return;
        const s = stateRef.current;
        if (host) {
          if (!s) return;
          if (event === 'hello') c.send('state', s);
          if (event === 'votes') {
            const { id, round, votes } = payload as { id: string; round: number; votes: Vote[] };
            if (s.phase !== 'swiping' || round !== s.round || !s.players.some((p) => p.id === id)) return;
            secretVotes.current[id] = votes;
            if (!s.done.includes(id)) commit({ ...s, done: [...s.done, id] });
            else c.send('state', s);
          }
        } else if (event === 'state') {
          const next = payload as RoomState;
          if (next.code !== code) return;
          stateRef.current = next;
          setState(next);
          setStatus((prev) => (prev === 'host-left' ? prev : 'connected'));
          if (pendingVotes.current && (next.done.includes(me.id) || next.round !== pendingVotes.current.round)) {
            pendingVotes.current = null;
          }
        }
      },
    });
    conn.current = c;

    if (!host) {
      const started = Date.now();
      timers.push(
        setInterval(() => {
          if (stateRef.current) return;
          if (Date.now() - started > NOT_FOUND_AFTER) setStatus('not-found');
          else c.send('hello', me);
        }, HELLO_EVERY),
      );
      // Keep re-sending this player's votes until the host confirms them.
      timers.push(
        setInterval(() => {
          const p = pendingVotes.current;
          if (p) c.send('votes', { id: me.id, ...p });
        }, RESEND_VOTES_EVERY),
      );
      setTimeout(() => alive && c.send('hello', me), 300);
    }

    return () => {
      alive = false;
      timers.forEach(clearInterval);
      c.leave();
      conn.current = null;
    };
    // The room connection lives for the whole visit to this code.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, me.id, host]);

  const startRound = useCallback(
    (items?: Item[], label?: string) => {
      const s = stateRef.current;
      if (!host || !s) return;
      secretVotes.current = {};
      commit({
        ...s,
        phase: 'swiping',
        round: s.round + 1,
        items: items ?? s.items,
        deckLabel: label ?? s.deckLabel,
        players: membersRef.current,
        done: [],
        votes: {},
        chaos: null,
      });
    },
    [host, commit],
  );

  const setDeck = useCallback(
    (label: string, items: Item[]) => {
      const s = stateRef.current;
      if (host && s) commit({ ...s, deckLabel: label, items });
    },
    [host, commit],
  );

  const submitVotes = useCallback(
    (votes: Vote[]) => {
      const s = stateRef.current;
      if (!s) return;
      if (host) {
        secretVotes.current[me.id] = votes;
        commit({ ...s, done: s.done.includes(me.id) ? s.done : [...s.done, me.id] });
      } else {
        pendingVotes.current = { round: s.round, votes };
        conn.current?.send('votes', { id: me.id, round: s.round, votes });
      }
    },
    [host, me.id, commit],
  );

  const showResultsNow = useCallback(() => {
    const s = stateRef.current;
    if (host && s && s.phase === 'swiping' && s.done.length > 0) commit(finish(s, secretVotes.current));
  }, [host, commit]);

  const backToLobby = useCallback(() => {
    const s = stateRef.current;
    if (host && s) commit({ ...s, phase: 'lobby', players: [], done: [], votes: {}, chaos: null });
  }, [host, commit]);

  const chaosPick = useCallback(
    (poolSize: number) => {
      const s = stateRef.current;
      if (!host || !s || s.phase !== 'results') return;
      const pos = Math.floor(Math.random() * Math.max(1, poolSize));
      commit({ ...s, chaos: { pos, seq: (s.chaos?.seq ?? 0) + 1 } });
    },
    [host, commit],
  );

  return { status, members, state, startRound, setDeck, submitVotes, showResultsNow, backToLobby, chaosPick };
}

/** End the round: reveal the votes of everyone who finished. */
function finish(s: RoomState, votes: Record<string, Vote[]>): RoomState {
  const revealed: Record<string, Vote[]> = {};
  for (const id of s.done) if (votes[id]) revealed[id] = votes[id];
  return { ...s, phase: 'results', votes: revealed, chaos: null };
}
