import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';
import { CharacterData } from '../characters';

interface VictoryData {
  winner: number;
  winnerData: CharacterData;
  p1Wins: number;
  p2Wins: number;
}

export class VictoryScene extends Phaser.Scene {
  private victoryData!: VictoryData;

  constructor() {
    super({ key: 'VictoryScene' });
  }

  init(data: VictoryData) {
    this.victoryData = data;
  }

  create() {
    this.cameras.main.fadeIn(500);
    
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.background);
    
    const graphics = this.add.graphics();
    graphics.lineStyle(2, COLORS.secondary, 0.3);
    for (let i = 0; i < GAME_WIDTH; i += 40) {
      graphics.lineBetween(i, 0, i, GAME_HEIGHT);
    }
    for (let i = 0; i < GAME_HEIGHT; i += 40) {
      graphics.lineBetween(0, i, GAME_WIDTH, i);
    }
    
    const victoryBg = this.add.rectangle(GAME_WIDTH / 2, 120, 600, 100, COLORS.primary, 0.8);
    victoryBg.setStrokeStyle(4, COLORS.secondary);
    
    const victoryText = this.add.text(GAME_WIDTH / 2, 120, 'VICTORY!', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '72px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    });
    victoryText.setOrigin(0.5);
    
    this.tweens.add({
      targets: victoryText,
      scale: { from: 0.5, to: 1.1 },
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    
    const winnerPortrait = this.add.rectangle(GAME_WIDTH / 2, 320, 200, 250, this.victoryData.winnerData.color);
    winnerPortrait.setStrokeStyle(6, COLORS.secondary);
    
    const winnerLabel = this.add.text(GAME_WIDTH / 2, 200, `PLAYER ${this.victoryData.winner}`, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '32px',
      color: this.victoryData.winner === 1 ? '#00FF00' : '#0088FF',
    });
    winnerLabel.setOrigin(0.5);
    
    const winnerName = this.add.text(GAME_WIDTH / 2, 480, this.victoryData.winnerData.name, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '48px',
      color: '#FFFFFF',
      stroke: '#8B0000',
      strokeThickness: 4,
    });
    winnerName.setOrigin(0.5);
    
    const scoreText = this.add.text(GAME_WIDTH / 2, 540, `Final Score: ${this.victoryData.p1Wins} - ${this.victoryData.p2Wins}`, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#AAAAAA',
    });
    scoreText.setOrigin(0.5);
    
    const rematchButton = this.createButton(GAME_WIDTH / 2 - 150, GAME_HEIGHT - 100, 'REMATCH', () => {
      this.scene.start('CharacterSelectScene');
    });
    
    const menuButton = this.createButton(GAME_WIDTH / 2 + 150, GAME_HEIGHT - 100, 'MENU', () => {
      this.scene.start('MenuScene');
    });
    
    try {
      const successSound = this.sound.add('success', { volume: 0.5 });
      successSound.play();
    } catch (e) {
      console.log('Sound not loaded');
    }
  }

  private createButton(x: number, y: number, text: string, callback: () => void): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    
    const bg = this.add.rectangle(0, 0, 200, 50, COLORS.primary);
    bg.setStrokeStyle(3, COLORS.secondary);
    
    const label = this.add.text(0, 0, text, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '24px',
      color: '#FFFFFF',
    });
    label.setOrigin(0.5);
    
    container.add([bg, label]);
    container.setInteractive(new Phaser.Geom.Rectangle(-100, -25, 200, 50), Phaser.Geom.Rectangle.Contains);
    
    container.on('pointerover', () => {
      bg.setFillStyle(COLORS.accent);
    });
    
    container.on('pointerout', () => {
      bg.setFillStyle(COLORS.primary);
    });
    
    container.on('pointerdown', () => {
      this.cameras.main.fade(300, 0, 0, 0);
      this.time.delayedCall(300, callback);
    });
    
    return container;
  }
}
