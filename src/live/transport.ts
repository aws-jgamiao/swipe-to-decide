import 'react-native-url-polyfill/auto';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';

export type Member = { id: string; name: string };
export type LinkStatus = 'connecting' | 'connected' | 'error';

export type Handlers = {
  onEvent: (event: string, payload: unknown) => void;
  /** Everyone currently in the room, yourself included. */
  onMembers: (members: Member[]) => void;
  onStatus: (status: LinkStatus) => void;
};

export type Connection = {
  send: (event: string, payload: unknown) => void;
  leave: () => void;
};

let client: SupabaseClient | null = null;
function supabase() {
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

/** A public Realtime channel per room: broadcast for messages, presence for who is here. */
function connectSupabase(code: string, me: Member, h: Handlers): Connection {
  const channel: RealtimeChannel = supabase().channel(`swipe-room:${code}`, {
    config: { broadcast: { self: false }, presence: { key: me.id } },
  });

  channel
    .on('broadcast', { event: '*' }, (msg) => h.onEvent(msg.event, msg.payload))
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<{ name: string }>();
      h.onMembers(Object.entries(state).map(([id, metas]) => ({ id, name: metas[0]?.name ?? '?' })));
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ name: me.name });
        h.onStatus('connected');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        h.onStatus('error');
      }
    });

  return {
    send: (event, payload) => {
      channel.send({ type: 'broadcast', event, payload }).catch(() => {});
    },
    leave: () => {
      channel.untrack().catch(() => {});
      supabase().removeChannel(channel);
    },
  };
}

type LocalMsg =
  | { kind: 'event'; event: string; payload: unknown }
  | { kind: 'join' | 'here' | 'leave'; member: Member };

/**
 * Same-browser stand-in for Supabase, for testing several tabs without a network.
 * Turn it on with ?transport=local in the web address.
 */
function connectLocal(code: string, me: Member, h: Handlers): Connection {
  const bc = new BroadcastChannel(`swipe-room:${code}`);
  const members = new Map<string, Member>([[me.id, me]]);
  const emit = () => h.onMembers([...members.values()]);
  bc.onmessage = (e: MessageEvent<LocalMsg>) => {
    const m = e.data;
    if (m.kind === 'event') return h.onEvent(m.event, m.payload);
    if (m.kind === 'leave') members.delete(m.member.id);
    else members.set(m.member.id, m.member);
    if (m.kind === 'join') bc.postMessage({ kind: 'here', member: me } satisfies LocalMsg);
    emit();
  };
  const bye = () => bc.postMessage({ kind: 'leave', member: me } satisfies LocalMsg);
  window.addEventListener('pagehide', bye);
  setTimeout(() => {
    bc.postMessage({ kind: 'join', member: me } satisfies LocalMsg);
    emit();
    h.onStatus('connected');
  }, 50);
  return {
    send: (event, payload) => bc.postMessage({ kind: 'event', event, payload } satisfies LocalMsg),
    leave: () => {
      bye();
      window.removeEventListener('pagehide', bye);
      bc.close();
    },
  };
}

function wantsLocalTransport() {
  return Platform.OS === 'web' && typeof location !== 'undefined' && /[?&]transport=local\b/.test(location.search);
}

export function connectRoom(code: string, me: Member, handlers: Handlers): Connection {
  handlers.onStatus('connecting');
  return wantsLocalTransport() ? connectLocal(code, me, handlers) : connectSupabase(code, me, handlers);
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function newRoomCode(): string {
  return Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
}

export function cleanCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
