import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { ModeSelectScene } from './scenes/ModeSelectScene';
import { CharacterSelectScene } from './scenes/CharacterSelectScene';
import { FightScene } from './scenes/FightScene';
import { VictoryScene } from './scenes/VictoryScene';
import { OnlineLobbyScene } from './scenes/OnlineLobbyScene';
import { OnlineFightScene } from './scenes/OnlineFightScene';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const COLORS = {
  primary: 0x8B0000,
  secondary: 0xFFD700,
  background: 0x1C1C1C,
  text: 0xFFFFFF,
  accent: 0xFF4500,
  health: 0x32CD32,
  healthLow: 0xFF0000,
  damage: 0xFF0000,
};

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#1C1C1C',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 800 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    BootScene, 
    MenuScene, 
    ModeSelectScene, 
    CharacterSelectScene, 
    FightScene, 
    VictoryScene,
    OnlineLobbyScene,
    OnlineFightScene,
  ],
};
