import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';

export class ModeSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ModeSelectScene' });
  }

  create() {
    this.cameras.main.fadeIn(500);
    
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.background);
    
    this.createBackground();
    this.createTitle();
    this.createModeButtons();
    this.createBackButton();
  }

  private createBackground() {
    const graphics = this.add.graphics();
    graphics.lineStyle(2, COLORS.primary, 0.3);
    for (let i = 0; i < GAME_WIDTH; i += 50) {
      graphics.lineBetween(i, 0, i, GAME_HEIGHT);
    }
    for (let i = 0; i < GAME_HEIGHT; i += 50) {
      graphics.lineBetween(0, i, GAME_WIDTH, i);
    }
  }

  private createTitle() {
    const title = this.add.text(GAME_WIDTH / 2, 120, 'SELECT GAME MODE', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '56px',
      color: '#FFD700',
      stroke: '#8B0000',
      strokeThickness: 6,
    });
    title.setOrigin(0.5);
  }

  private createModeButtons() {
    this.createModeButton(
      GAME_WIDTH / 2 - 200,
      GAME_HEIGHT / 2,
      'LOCAL\n2 PLAYER',
      'Same keyboard\nP1: WASD + JKL\nP2: Arrows + 123',
      0x00AA00,
      () => this.startLocalGame()
    );

    this.createModeButton(
      GAME_WIDTH / 2 + 200,
      GAME_HEIGHT / 2,
      'ONLINE\nMULTIPLAYER',
      'Create or join\na match online',
      0x0088FF,
      () => this.startOnlineGame()
    );
  }

  private createModeButton(
    x: number, 
    y: number, 
    title: string, 
    description: string, 
    color: number, 
    callback: () => void
  ) {
    const container = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, 300, 250, 0x222222);
    bg.setStrokeStyle(4, color);

    const icon = this.add.rectangle(0, -50, 80, 80, color);
    icon.setStrokeStyle(2, 0xFFFFFF);

    const titleText = this.add.text(0, 30, title, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#FFFFFF',
      align: 'center',
    });
    titleText.setOrigin(0.5);

    const descText = this.add.text(0, 90, description, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#AAAAAA',
      align: 'center',
    });
    descText.setOrigin(0.5);

    container.add([bg, icon, titleText, descText]);
    container.setInteractive(new Phaser.Geom.Rectangle(-150, -125, 300, 250), Phaser.Geom.Rectangle.Contains);

    container.on('pointerover', () => {
      bg.setFillStyle(0x333333);
      this.tweens.add({
        targets: container,
        scale: 1.05,
        duration: 100,
      });
    });

    container.on('pointerout', () => {
      bg.setFillStyle(0x222222);
      this.tweens.add({
        targets: container,
        scale: 1,
        duration: 100,
      });
    });

    container.on('pointerdown', callback);
  }

  private createBackButton() {
    const backBtn = this.add.container(100, GAME_HEIGHT - 50);
    
    const bg = this.add.rectangle(0, 0, 120, 40, COLORS.primary);
    bg.setStrokeStyle(2, COLORS.secondary);
    
    const text = this.add.text(0, 0, '< BACK', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
    });
    text.setOrigin(0.5);
    
    backBtn.add([bg, text]);
    backBtn.setInteractive(new Phaser.Geom.Rectangle(-60, -20, 120, 40), Phaser.Geom.Rectangle.Contains);
    
    backBtn.on('pointerover', () => bg.setFillStyle(COLORS.accent));
    backBtn.on('pointerout', () => bg.setFillStyle(COLORS.primary));
    backBtn.on('pointerdown', () => {
      this.cameras.main.fade(300, 0, 0, 0);
      this.time.delayedCall(300, () => {
        this.scene.start('MenuScene');
      });
    });
  }

  private startLocalGame() {
    this.cameras.main.fade(300, 0, 0, 0);
    this.time.delayedCall(300, () => {
      this.scene.start('CharacterSelectScene', { isOnline: false });
    });
  }

  private startOnlineGame() {
    this.cameras.main.fade(300, 0, 0, 0);
    this.time.delayedCall(300, () => {
      this.scene.start('OnlineLobbyScene');
    });
  }
}
