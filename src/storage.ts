import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { newId } from './live/transport';
import type { DeckKey } from './decks';

const KEY = 'swipe-to-decide:setup';

export type SavedSetup = {
  deck: DeckKey;
  names: string[];
  custom: string;
  mode: 'local' | 'live';
  myName: string;
  /** Stable id for live rooms, so reopening the app rejoins as the same person. */
  playerId: string;
};

export async function loadSetup(): Promise<Partial<SavedSetup>> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveSetup(setup: SavedSetup): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(setup));
  } catch {
    // Saving is a convenience; the app works without it.
  }
}

/**
 * On the web each tab is its own player (handy for trying a room in several tabs),
 * so the id lives in sessionStorage. On phones the saved id is reused.
 */
export function webTabId(): string | null {
  if (Platform.OS !== 'web' || typeof sessionStorage === 'undefined') return null;
  try {
    let id = sessionStorage.getItem('swipe-to-decide:id');
    if (!id) {
      id = newId();
      sessionStorage.setItem('swipe-to-decide:id', id);
    }
    return id;
  } catch {
    return null;
  }
}
