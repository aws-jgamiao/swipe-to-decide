import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DeckKey } from './decks';

const KEY = 'swipe-to-decide:setup';

export type SavedSetup = {
  deck: DeckKey;
  names: string[];
  custom: string;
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
