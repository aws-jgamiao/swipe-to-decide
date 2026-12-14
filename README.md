# Swipe to Decide

Everyone swipes. The first thing you all like wins.

A small Expo (React Native) app for groups that can't decide where to eat, what to watch or what to do this weekend. Each person swipes through the same options. Swipe right for yes, left for nope, or up for a must-have, which counts double. An option everyone said yes to is a match. If nothing matches, you can rematch the top 3 or let **Chaos pick** choose for you.

**Live web app:** https://aws-jgamiao.github.io/swipe-to-decide/

## Features

- Decks for Lunch, Movie night and Weekend plans, plus a Custom deck (one option per line)
- Pass-and-play for 2–8 people on one phone, with a hand-off screen so nobody sees anyone else's picks
- Solo mode against two bots, for trying it out
- Drag gestures with Yes / Nope / Must! stamps, plus buttons, and arrow keys on web
- Results ranked with who-liked-what avatars, Rematch top 3, Chaos pick and confetti
- Light and dark themes; the deck and player names are remembered on the device

The places and prices in the built-in decks are sample content.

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
src/theme.ts             colours (light/dark) and fonts
src/components/          SwipeDeck (PanResponder + Animated), Card, Glyph (SVG), Confetti, ui
src/screens/             SetupScreen, HandoffScreen, PlayScreen, ResultScreen
```

A round is one screen whose phases are held in state, so Expo Router isn't needed yet. Add it when the app gets real routes, for example `/room/[code]` for live rooms.

## Ideas for next

- Live rooms: join with a 4-letter code from separate phones (Supabase Realtime or Firebase)
- Nearby restaurants pulled from a maps API
- Veto cards, timers, and sharing the winner to a group chat
- A custom app icon and splash screen
