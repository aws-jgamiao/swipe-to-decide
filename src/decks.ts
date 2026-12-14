import type { GlyphName } from './components/Glyph';

export type Item = {
  name: string;
  glyph: GlyphName;
  tags: string[];
  color: string;
};

export type DeckKey = 'lunch' | 'movie' | 'weekend' | 'custom';

export const CARD_COLORS = ['#ff4f5e', '#ff8a3d', '#3a7bff', '#7a4cff', '#e0457b', '#2f9bd6', '#d9622b', '#5a3fd1'];
export const AVATAR_COLORS = ['#7a4cff', '#ff4f5e', '#2f9bd6', '#d9622b', '#e0457b', '#3a7bff', '#5a3fd1', '#b8336a'];

type Raw = [string, GlyphName, string[]];

// Sample content: swap in your own places and prices.
export const DECKS: Record<DeckKey, { label: string; icon: GlyphName; items: Raw[] }> = {
  lunch: {
    label: 'Lunch',
    icon: 'bowl',
    items: [
      ['Ramen house', 'bowl', ['₱₱', '10 min walk', 'Cozy']],
      ['Wood-fired pizza', 'slice', ['₱₱', 'Delivery ok', 'Share plates']],
      ['Smash burgers', 'burger', ['₱₱', '5 min walk', 'Messy']],
      ['Chicken inasal', 'skewer', ['₱', 'Unli rice', 'Quick']],
      ['Street tacos', 'taco', ['₱', '15 min ride', 'Loud']],
      ['Korean BBQ', 'skewer', ['₱₱₱', 'Long lunch', 'Grill it']],
      ['Pho', 'bowl', ['₱₱', '10 min ride', 'Light']],
      ['Milk tea and fries', 'cup', ['₱', 'Snack mode', 'Sweet']],
    ],
  },
  movie: {
    label: 'Movie night',
    icon: 'popcorn',
    items: [
      ['Horror', 'ghost', ['Lights off', 'Jump scares']],
      ['Rom-com', 'heart', ['Feel-good', 'Easy watch']],
      ['Anime film', 'star', ['Gorgeous', 'Subtitled']],
      ['Heist thriller', 'bolt', ['Twisty', 'Two hours']],
      ['Animated family', 'popcorn', ['Everyone', 'Snacks']],
      ['Documentary', 'spark', ['Learn stuff', 'Chill']],
      ['Action blockbuster', 'bolt', ['Loud', 'Big screen']],
      ['Old classic', 'star', ['Black and white', 'Cultured']],
    ],
  },
  weekend: {
    label: 'Weekend plans',
    icon: 'mountain',
    items: [
      ['Beach day', 'wave', ['Full day', 'Sunscreen']],
      ['Sunrise hike', 'mountain', ['Early start', 'Free']],
      ['Karaoke night', 'mic', ['Rent a room', 'Loud']],
      ['Board games', 'dice', ['At home', 'Cheap']],
      ['Café hopping', 'cup', ['Afternoon', '₱₱']],
      ['Night market', 'lantern', ['After dark', 'Street food']],
      ['Movie marathon', 'popcorn', ['Couch', 'Blankets']],
      ['Arcade and mall', 'bolt', ['Indoors', 'Aircon']],
    ],
  },
  custom: { label: 'Custom', icon: 'spark', items: [] },
};

const CUSTOM_GLYPHS: GlyphName[] = ['spark', 'star', 'heart', 'bolt'];

export function deckItems(key: DeckKey, custom: string): Item[] {
  if (key !== 'custom') {
    return DECKS[key].items.map(([name, glyph, tags], i) => ({
      name,
      glyph,
      tags,
      color: CARD_COLORS[i % CARD_COLORS.length],
    }));
  }
  return custom
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((name, i) => ({
      name,
      glyph: CUSTOM_GLYPHS[i % CUSTOM_GLYPHS.length],
      tags: [],
      color: CARD_COLORS[i % CARD_COLORS.length],
    }));
}
