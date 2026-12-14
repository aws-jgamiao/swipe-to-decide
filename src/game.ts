import type { Item } from './decks';

/** 0 = nope, 1 = yes, 2 = must-have (counts double). */
export type Vote = 0 | 1 | 2;

export type Player = {
  name: string;
  /** Stable index used for the avatar colour. */
  id: number;
  bot: boolean;
};

export type Ranked = {
  item: Item;
  index: number;
  yes: Player[];
  stars: Player[];
  score: number;
  /** Everyone voted yes or must-have. */
  all: boolean;
};

export function shuffle<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function botVotes(count: number): Vote[] {
  return Array.from({ length: count }, () => {
    if (Math.random() < 0.12) return 2;
    return Math.random() < 0.6 ? 1 : 0;
  });
}

/** Unanimous options first, then by score (stars count double). */
export function rank(items: Item[], players: Player[], votes: Vote[][]): Ranked[] {
  return items
    .map((item, index) => {
      const yes = players.filter((_, p) => votes[p][index] > 0);
      const stars = players.filter((_, p) => votes[p][index] === 2);
      const score = players.reduce((sum, _, p) => sum + votes[p][index], 0);
      return { item, index, yes, stars, score, all: yes.length === players.length };
    })
    .sort((a, b) => Number(b.all) - Number(a.all) || b.score - a.score);
}

/** "Your turn" for a player called "You", otherwise "Mia's turn". */
export function possessive(name: string): string {
  return name.toLowerCase() === 'you' ? 'Your' : `${name}'s`;
}

export function isYou(name: string): boolean {
  return name.toLowerCase() === 'you';
}
