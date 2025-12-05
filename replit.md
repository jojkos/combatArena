# Kombat Fury - 2 Player Fighting Game

## Overview
A web-based 1v1 2D fighting game inspired by Mortal Kombat and Street Fighter, featuring local two-player combat and online multiplayer via Socket.io, character selection, special moves, and best-of-3 round battles.

## Tech Stack
- **Frontend**: React, TypeScript, Phaser 3 (Arcade Physics)
- **Backend**: Express.js, Node.js, Socket.io
- **Build**: Vite

## Game Features
- **Character Selection**: 4 unique fighters (Blaze, Frost, Shadow, Thunder) with different stats
- **Combat System**: Light punch, heavy kick, block (80% damage reduction), special projectile attacks
- **Physics**: Gravity-based movement with walking, jumping, and crouching
- **Health System**: 100 HP per fighter with visual health bars
- **Round System**: Best-of-3 matches with 90-second round timer
- **Victory Detection**: KO or timeout determines round winner
- **Game Modes**: Local 2-player and Online multiplayer

## Controls

### Player 1 (Left Side)
- **A/D**: Move left/right
- **W**: Jump
- **S**: Crouch
- **J**: Light Punch (8 damage, fast)
- **K**: Heavy Kick (15 damage, slow)
- **L**: Block (hold to reduce incoming damage by 80%)
- **U**: Special Attack (projectile)

### Player 2 (Right Side)
- **Arrow Keys**: Move (Left/Right/Up to jump/Down to crouch)
- **1**: Light Punch
- **2**: Heavy Kick
- **3**: Block
- **0**: Special Attack

## Online Multiplayer
- **Create Match**: Host creates a 4-letter room code
- **Join Match**: Guest enters the room code to join
- **Real-time Sync**: Position, attacks, and damage synchronized via Socket.io
- **Character Selection**: Both players select characters in the lobby

## Project Structure
```
client/
├── src/
│   ├── game/
│   │   ├── config.ts          # Phaser game configuration
│   │   ├── characters.ts      # Fighter data and stats
│   │   ├── entities/
│   │   │   └── Fighter.ts     # Fighter class with combat/movement
│   │   └── scenes/
│   │       ├── BootScene.ts   # Asset loading
│   │       ├── MenuScene.ts   # Main menu
│   │       ├── ModeSelectScene.ts      # Local vs Online selection
│   │       ├── CharacterSelectScene.ts # Local character select
│   │       ├── OnlineLobbyScene.ts     # Online matchmaking lobby
│   │       ├── FightScene.ts           # Local battle arena
│   │       ├── OnlineFightScene.ts     # Online battle arena
│   │       └── VictoryScene.ts
│   └── App.tsx                # React wrapper for Phaser
server/
├── index.ts                   # Express server
├── routes.ts                  # API routes
└── socket.ts                  # Socket.io multiplayer logic
```

## Color Scheme
- Primary: #8B0000 (Dark Red)
- Secondary: #FFD700 (Gold)
- Background: #1C1C1C (Charcoal)
- Text: #FFFFFF (White)
- Accent: #FF4500 (Orange-Red)
- Health: #32CD32 (Lime Green)

## Recent Changes
- December 5, 2025: Added online multiplayer
  - Socket.io server for real-time game state sync
  - Mode selection screen (Local vs Online)
  - Online lobby with room code system
  - Online fight scene with networked combat
  - Fixed visual bug where defeated players appeared darkened at round start
  - Added "Start Fight" button for local games

## Running the Game
The game runs automatically via the "Start Game" workflow which executes `npm run dev`.

## Future Enhancements
- Server-authoritative hit detection for online mode
- Spectator mode
- Additional characters and stages
- Combo system
- Sound effects and music
- Training mode
