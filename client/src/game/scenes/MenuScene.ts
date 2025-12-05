import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';

export class MenuScene extends Phaser.Scene {
  private titleText!: Phaser.GameObjects.Text;
  private startButton!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.background);

    this.createBackground();
    this.createTitle();
    this.createStartButton();
    this.createControls();

    this.input.keyboard?.on('keydown-ENTER', () => {
      this.startGame();
    });

    this.input.keyboard?.on('keydown-SPACE', () => {
      this.startGame();
    });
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

    this.add.rectangle(GAME_WIDTH / 2, 10, GAME_WIDTH - 40, 8, COLORS.primary);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 10, GAME_WIDTH - 40, 8, COLORS.primary);
    
    this.add.rectangle(GAME_WIDTH / 2, 10, GAME_WIDTH - 60, 4, COLORS.secondary);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 10, GAME_WIDTH - 60, 4, COLORS.secondary);
  }

  private createTitle() {
    const titleContainer = this.add.container(GAME_WIDTH / 2, 150);

    const shadowText = this.add.text(4, 4, 'KOMBAT\nFURY', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '96px',
      color: '#000000',
      align: 'center',
    });
    shadowText.setOrigin(0.5);

    this.titleText = this.add.text(0, 0, 'KOMBAT\nFURY', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '96px',
      color: '#FFD700',
      align: 'center',
      stroke: '#8B0000',
      strokeThickness: 8,
    });
    this.titleText.setOrigin(0.5);

    titleContainer.add([shadowText, this.titleText]);

    this.tweens.add({
      targets: this.titleText,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const subtitle = this.add.text(GAME_WIDTH / 2, 280, '2 PLAYER BATTLE', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '32px',
      color: '#FF4500',
    });
    subtitle.setOrigin(0.5);
  }

  private createStartButton() {
    this.startButton = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 50);

    const buttonBg = this.add.rectangle(0, 0, 300, 70, COLORS.primary);
    buttonBg.setStrokeStyle(4, COLORS.secondary);

    const buttonText = this.add.text(0, 0, 'PRESS START', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '36px',
      color: '#FFFFFF',
    });
    buttonText.setOrigin(0.5);

    this.startButton.add([buttonBg, buttonText]);
    this.startButton.setInteractive(new Phaser.Geom.Rectangle(-150, -35, 300, 70), Phaser.Geom.Rectangle.Contains);

    this.startButton.on('pointerover', () => {
      buttonBg.setFillStyle(COLORS.accent);
    });

    this.startButton.on('pointerout', () => {
      buttonBg.setFillStyle(COLORS.primary);
    });

    this.startButton.on('pointerdown', () => {
      this.startGame();
    });

    this.tweens.add({
      targets: this.startButton,
      alpha: 0.5,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });
  }

  private createControls() {
    const controlsY = GAME_HEIGHT - 150;
    
    const p1Title = this.add.text(200, controlsY - 40, 'PLAYER 1', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#FFD700',
    });
    p1Title.setOrigin(0.5);

    const p1Controls = this.add.text(200, controlsY + 20, 'WASD - Move\nJ - Punch\nK - Kick\nL - Block\nU - Special', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      color: '#FFFFFF',
      align: 'center',
    });
    p1Controls.setOrigin(0.5);

    const vsText = this.add.text(GAME_WIDTH / 2, controlsY, 'VS', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '48px',
      color: '#FF4500',
    });
    vsText.setOrigin(0.5);

    const p2Title = this.add.text(GAME_WIDTH - 200, controlsY - 40, 'PLAYER 2', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#FFD700',
    });
    p2Title.setOrigin(0.5);

    const p2Controls = this.add.text(GAME_WIDTH - 200, controlsY + 20, 'Arrows - Move\n1 - Punch\n2 - Kick\n3 - Block\n0 - Special', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      color: '#FFFFFF',
      align: 'center',
    });
    p2Controls.setOrigin(0.5);
  }

  private startGame() {
    this.cameras.main.fade(500, 0, 0, 0);
    this.time.delayedCall(500, () => {
      this.scene.start('ModeSelectScene');
    });
  }
}
