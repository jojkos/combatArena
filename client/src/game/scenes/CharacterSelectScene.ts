import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';
import { CHARACTERS, CharacterData } from '../characters';

interface CharacterSelectData {
  isOnline?: boolean;
  roomCode?: string;
  playerNum?: number;
}

export class CharacterSelectScene extends Phaser.Scene {
  private p1Selection: number = 0;
  private p2Selection: number = 1;
  private characterCards: Phaser.GameObjects.Container[] = [];
  private p1Cursor!: Phaser.GameObjects.Rectangle;
  private p2Cursor!: Phaser.GameObjects.Rectangle;
  private p1Preview!: Phaser.GameObjects.Container;
  private p2Preview!: Phaser.GameObjects.Container;
  private startButton!: Phaser.GameObjects.Container;
  private isOnline: boolean = false;
  private roomCode: string = '';
  private playerNum: number = 1;
  private gameStarting: boolean = false;

  constructor() {
    super({ key: 'CharacterSelectScene' });
  }

  init(data: CharacterSelectData) {
    this.isOnline = data?.isOnline || false;
    this.roomCode = data?.roomCode || '';
    this.playerNum = data?.playerNum || 1;
    this.gameStarting = false;
  }

  create() {
    this.p1Selection = 0;
    this.p2Selection = 1;
    this.characterCards = [];

    this.cameras.main.fadeIn(500);
    this.createBackground();
    this.createTitle();
    this.createCharacterGrid();
    this.createPlayerPreviews();
    this.createStartButton();
    this.createInstructions();
    this.createBackButton();
    this.setupInput();
  }

  private createBackground() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.background);
    
    const graphics = this.add.graphics();
    graphics.lineStyle(1, COLORS.primary, 0.2);
    for (let i = 0; i < GAME_WIDTH; i += 30) {
      graphics.lineBetween(i, 0, i, GAME_HEIGHT);
    }
    for (let i = 0; i < GAME_HEIGHT; i += 30) {
      graphics.lineBetween(0, i, GAME_WIDTH, i);
    }
  }

  private createTitle() {
    const title = this.add.text(GAME_WIDTH / 2, 50, 'SELECT YOUR FIGHTER', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '48px',
      color: '#FFD700',
      stroke: '#8B0000',
      strokeThickness: 4,
    });
    title.setOrigin(0.5);

    const modeText = this.add.text(GAME_WIDTH / 2, 90, 'LOCAL 2 PLAYER MODE', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      color: '#00FF00',
    });
    modeText.setOrigin(0.5);
  }

  private createCharacterGrid() {
    const startX = GAME_WIDTH / 2 - 250;
    const startY = 180;
    const cardWidth = 120;
    const cardHeight = 150;
    const gap = 20;

    CHARACTERS.forEach((char, index) => {
      const x = startX + (index % 4) * (cardWidth + gap);
      const y = startY;
      
      const card = this.createCharacterCard(char, x, y, cardWidth, cardHeight);
      this.characterCards.push(card);
    });

    this.p1Cursor = this.add.rectangle(
      startX,
      startY,
      cardWidth + 10,
      cardHeight + 10
    );
    this.p1Cursor.setStrokeStyle(4, 0x00FF00);
    this.p1Cursor.setFillStyle(0x00FF00, 0.1);

    this.p2Cursor = this.add.rectangle(
      startX + (cardWidth + gap),
      startY,
      cardWidth + 10,
      cardHeight + 10
    );
    this.p2Cursor.setStrokeStyle(4, 0x0088FF);
    this.p2Cursor.setFillStyle(0x0088FF, 0.1);

    this.updateCursors();
  }

  private createCharacterCard(char: CharacterData, x: number, y: number, width: number, height: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, width, height, 0x333333);
    bg.setStrokeStyle(2, COLORS.secondary);

    const portrait = this.add.rectangle(0, -20, width - 20, height - 60, char.color);

    const nameText = this.add.text(0, height / 2 - 25, char.name, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '18px',
      color: '#FFFFFF',
    });
    nameText.setOrigin(0.5);

    container.add([bg, portrait, nameText]);
    return container;
  }

  private createPlayerPreviews() {
    this.p1Preview = this.add.container(180, 480);
    this.p2Preview = this.add.container(GAME_WIDTH - 180, 480);

    this.updatePreviews();
  }

  private updatePreviews() {
    this.p1Preview.removeAll(true);
    this.p2Preview.removeAll(true);

    const p1Char = CHARACTERS[this.p1Selection];
    const p2Char = CHARACTERS[this.p2Selection];

    const p1Label = this.add.text(0, -120, 'PLAYER 1', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '24px',
      color: '#00FF00',
    });
    p1Label.setOrigin(0.5);

    const p1Portrait = this.add.rectangle(0, 0, 150, 180, p1Char.color);
    p1Portrait.setStrokeStyle(3, 0x00FF00);

    const p1Name = this.add.text(0, 110, p1Char.name, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#FFD700',
    });
    p1Name.setOrigin(0.5);

    this.p1Preview.add([p1Label, p1Portrait, p1Name]);

    const p2Label = this.add.text(0, -120, 'PLAYER 2', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '24px',
      color: '#0088FF',
    });
    p2Label.setOrigin(0.5);

    const p2Portrait = this.add.rectangle(0, 0, 150, 180, p2Char.color);
    p2Portrait.setStrokeStyle(3, 0x0088FF);

    const p2Name = this.add.text(0, 110, p2Char.name, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#FFD700',
    });
    p2Name.setOrigin(0.5);

    this.p2Preview.add([p2Label, p2Portrait, p2Name]);
  }

  private createStartButton() {
    this.startButton = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 120);

    const buttonBg = this.add.rectangle(0, 0, 250, 60, COLORS.primary);
    buttonBg.setStrokeStyle(4, COLORS.secondary);

    const buttonText = this.add.text(0, 0, 'START FIGHT!', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '32px',
      color: '#FFFFFF',
    });
    buttonText.setOrigin(0.5);

    this.startButton.add([buttonBg, buttonText]);
    this.startButton.setInteractive(new Phaser.Geom.Rectangle(-125, -30, 250, 60), Phaser.Geom.Rectangle.Contains);

    this.startButton.on('pointerover', () => {
      buttonBg.setFillStyle(COLORS.accent);
      this.tweens.add({
        targets: this.startButton,
        scale: 1.05,
        duration: 100,
      });
    });

    this.startButton.on('pointerout', () => {
      buttonBg.setFillStyle(COLORS.primary);
      this.tweens.add({
        targets: this.startButton,
        scale: 1,
        duration: 100,
      });
    });

    this.startButton.on('pointerdown', () => {
      this.startGame();
    });

    this.tweens.add({
      targets: this.startButton,
      y: GAME_HEIGHT / 2 + 125,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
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
        this.scene.start('ModeSelectScene');
      });
    });
  }

  private createInstructions() {
    const instructions = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 40, 'P1: A/D to select  |  P2: LEFT/RIGHT to select  |  Click START or press ENTER', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      color: '#AAAAAA',
    });
    instructions.setOrigin(0.5);
  }

  private setupInput() {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;

    keyboard.on('keydown-A', () => this.moveP1Selection(-1));
    keyboard.on('keydown-D', () => this.moveP1Selection(1));

    keyboard.on('keydown-LEFT', () => this.moveP2Selection(-1));
    keyboard.on('keydown-RIGHT', () => this.moveP2Selection(1));

    keyboard.on('keydown-ENTER', () => this.startGame());
    keyboard.on('keydown-SPACE', () => this.startGame());
  }

  private moveP1Selection(dir: number) {
    this.p1Selection = Phaser.Math.Wrap(this.p1Selection + dir, 0, CHARACTERS.length);
    this.updateCursors();
    this.updatePreviews();
  }

  private moveP2Selection(dir: number) {
    this.p2Selection = Phaser.Math.Wrap(this.p2Selection + dir, 0, CHARACTERS.length);
    this.updateCursors();
    this.updatePreviews();
  }

  private startGame() {
    if (this.gameStarting) return;
    this.gameStarting = true;

    const fightText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'FIGHT!', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '96px',
      color: '#FF4500',
      stroke: '#000000',
      strokeThickness: 6,
    });
    fightText.setOrigin(0.5);
    fightText.setAlpha(0);

    this.tweens.add({
      targets: fightText,
      alpha: 1,
      scale: { from: 0.5, to: 1.2 },
      duration: 500,
      onComplete: () => {
        this.time.delayedCall(500, () => {
          this.scene.start('FightScene', {
            p1Character: CHARACTERS[this.p1Selection],
            p2Character: CHARACTERS[this.p2Selection],
            isOnline: false,
          });
        });
      }
    });
  }

  private updateCursors() {
    const startX = GAME_WIDTH / 2 - 250;
    const startY = 180;
    const cardWidth = 120;
    const gap = 20;

    this.p1Cursor.x = startX + this.p1Selection * (cardWidth + gap);
    this.p1Cursor.y = startY;

    this.p2Cursor.x = startX + this.p2Selection * (cardWidth + gap);
    this.p2Cursor.y = startY;
  }
}
