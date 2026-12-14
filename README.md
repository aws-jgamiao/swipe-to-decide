<p align="center"><img src="assets/brand/wordmark.png" alt="Swipe to Decide" width="420"></p>

# Swipe to Decide

Everyone swipes. The first thing you all like wins.

A small Expo (React Native) app for groups that can't decide where to eat, what to watch or what to do this weekend. Each person swipes through the same options. Swipe right for yes, left for nope, or up for a must-have, which counts double. An option everyone said yes to is a match. If nothing matches, you can rematch the top 3 or let **Chaos pick** choose for you.

**Live web app:** https://aws-jgamiao.github.io/swipe-to-decide/

## Features

- Decks for Lunch, Movie night and Weekend plans, plus a Custom deck (one option per line)
- **Live rooms:** create a room, share the 4-letter code or invite link, and everyone swipes on their own phone at the same time. Results appear for everyone at once, and the host's Chaos pick plays on every screen.
- **Pass the phone:** 2–8 people on one phone, with a hand-off screen so nobody sees anyone else's picks
- Solo mode against two bots, for trying it out
- Drag gestures with Yes / Nope / Must! stamps, plus buttons, and arrow keys on web
- Results ranked with who-liked-what avatars, Rematch top 3, Chaos pick and confetti
- Light and dark themes; the deck and player names are remembered on the device

The places and prices in the built-in decks are sample content.

## Live rooms (Supabase)

Live rooms use [Supabase Realtime](https://supabase.com/docs/guides/realtime) on a public channel per room (`swipe-room:CODE`): **broadcast** carries the messages and **presence** tracks who is in the room. No database tables or SQL are needed. The project URL and publishable key are in `src/config.ts`; you can override them with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY`. The publishable key is made to ship inside client apps.

How a round works (`src/live/useRoom.ts`):

- The phone that creates the room is the **host** and holds the room state. It broadcasts the state whenever something changes.
- Guests say `hello` when they join and get the current state back. If nobody answers within about 8 seconds, they see "No room called ABCD".
- Each phone shuffles and swipes the cards on its own, then sends its votes to the host, re-sending until the host confirms them. The host keeps the votes hidden until everyone online has finished, or until the host taps **Show results now**.
- If someone leaves mid-round, the round finishes without them. If the host leaves, the room closes.

To try a room in several browser tabs without the network, add `?transport=local` to the web address. Tabs then talk to each other through `BroadcastChannel` instead of Supabase.

## Run it without installing anything

- **Web:** every push to `main` builds and deploys to GitHub Pages through `.github/workflows/deploy.yml`. Open the link above on any phone or computer.
- **Expo Go on your phone:** open https://snack.expo.dev, choose **Import git repository**, paste this repo's URL, then scan the QR code with the Expo Go app.
- **In the browser:** open the repo on GitHub, press `.` or choose **Code → Codespaces**, then run `npm install && npx expo start --tunnel` and scan the QR code with Expo Go.

## Run it locally

```bash
npm install
npx expo start      # press w for web, or scan the QR code with Expo Go
npx tsc --noEmit    # typecheck
npx expo lint       # lint
```

## Project layout

```
App.tsx                  round state machine: setup → hand-off → swipe → results
src/game.ts              voting, ranking, bots (pure logic)
src/decks.ts             built-in decks and custom-deck parsing
src/storage.ts           remembers the setup with AsyncStorage
src/config.ts            Supabase project and web address
src/live/                transport (Supabase or local tabs) and the useRoom hook
src/theme.ts             colours (light/dark) and fonts
src/components/          SwipeDeck (PanResponder + Animated), Card, Glyph (SVG), Confetti, ui
src/screens/             SetupScreen, HandoffScreen, PlayScreen, ResultScreen, LiveGame (lobby, waiting, results)
assets/                  app icon, Android adaptive icon layers, splash, favicon; assets/brand has the logo
```

A round is one screen whose phases are held in state, so Expo Router isn't needed yet. On web, the room code lives in the address (`#ABCD`), so invite links open straight to the join form.

## Ideas for next

- Let a new host take over when the host leaves
- Nearby restaurants pulled from a maps API
- Veto cards, timers, and sharing the winner to a group chat
