# Card Rush 502

Card Rush 502 is a mobile take on the 502 shedding card game. Play against one to five computer opponents, get rid of your cards, and keep your score below 502.

Built with Expo, React Native, TypeScript, and Expo Router. Game history can be stored on the device or in Firebase Firestore.

## Screenshots

<p>
  <img src="screenshots/01_home.png" alt="Card Rush 502 home screen" width="220" />
  <img src="screenshots/03_midgame.png" alt="Card Rush 502 game in progress" width="220" />
  <img src="screenshots/10_history.png" alt="Card Rush 502 score history" width="220" />
</p>

## Features

- Play with two to six players, including one human and up to five computer opponents.
- Match cards by suit or rank, and use special cards to change the game.
- Track round scores and eliminate players who reach 502 points.
- Review completed games in the history screen.
- Enjoy animated cards and game controls.

## Getting started

### Requirements

- Node.js and npm
- Expo Go on a mobile device, or an Android/iOS development environment

### Install and run

```bash
npm ci
npx expo start
```

Use the Expo Go app to scan the QR code, or start a platform-specific target:

```bash
npm run android
npm run ios
npm run web
```

## Game rules

Each player starts with seven cards. On your turn, play a card matching the discard pile's suit or rank, or draw a card. Special cards include:

- **2:** The next player draws two cards; 2s can stack.
- **Ace of spades:** The next player draws five cards; another Ace can pass the penalty.
- **8:** Skips the next player's turn.
- **Jack:** Wild; choose the suit to continue.
- **Seven of hearts:** Ends the round immediately.

Cards left in hand add points at the end of a round. A player reaching 502 points is eliminated; the last remaining player wins.

## Game history and Firebase

Game results are always saved locally on the device. To enable cloud history, configure a Firebase web app in [`src/config/firebaseConfig.ts`](src/config/firebaseConfig.ts) and set up Firestore access for the `gameHistory` collection. When Firebase is unavailable or unconfigured, the app uses local history.

Firebase client configuration is included in the app bundle and is not a private credential. Protect your Firestore data with appropriate security rules; do not use unrestricted public read/write rules for a deployed app.

## Development

```bash
npm run typecheck
npm run simulate
```

`simulate` checks core game rules and runs computer-only games to validate the game engine.

## Project structure

```text
src/
  app/          Expo Router screens
  components/   Reusable game and interface components
  config/       Firebase client configuration
  game/         Cards, rules engine, AI, and game state hook
  services/     Firebase and game-history storage
  theme.ts      Shared colors and visual tokens
scripts/        Game-engine simulation checks
assets/         App icons and splash assets
screenshots/    App screenshots
```
