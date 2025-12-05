import Phaser from 'phaser';
import { io, Socket } from 'socket.io-client';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';
import { CHARACTERS } from '../characters';

export class OnlineLobbyScene extends Phaser.Scene {
  private socket!: Socket;
  private roomCode: string = '';
  private playerNum: number = 0;
  private isHost: boolean = false;
  private opponentJoined: boolean = false;
  private myCharacter: number = 0;
  private opponentCharacter: number = 0;
  private opponentReady: boolean = false;
  private statusText!: Phaser.GameObjects.Text;
  private roomCodeText!: Phaser.GameObjects.Text;
  private roomCodeInput!: Phaser.GameObjects.Text;
  private inputCode: string = '';
  private isInputMode: boolean = false;
  private characterCards: Phaser.GameObjects.Rectangle[] = [];
  private characterSelector!: Phaser.GameObjects.Container;
  private startButton!: Phaser.GameObjects.Container;
  private inputContainer!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'OnlineLobbyScene' });
  }

  create() {
    this.cameras.main.fadeIn(500);
    this.opponentJoined = false;
    this.opponentReady = false;
    this.myCharacter = 0;
    this.opponentCharacter = 0;
    this.inputCode = '';
    this.isInputMode = false;
    this.characterCards = [];
    
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.background);
    
    this.createBackground();
    this.createTitle();
    this.createLobbyUI();
    this.createBackButton();
    this.connectSocket();
    this.setupKeyboardInput();
  }

  private createBackground() {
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
    const title = this.add.text(GAME_WIDTH / 2, 60, 'ONLINE MULTIPLAYER', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '48px',
      color: '#FFD700',
      stroke: '#8B0000',
      strokeThickness: 4,
    });
    title.setOrigin(0.5);
  }

  private createLobbyUI() {
    this.createButton(GAME_WIDTH / 2 - 180, 160, 'CREATE MATCH', 0x00AA00, () => {
      this.createRoom();
    });

    this.createButton(GAME_WIDTH / 2 + 180, 160, 'JOIN MATCH', COLORS.primary, () => {
      this.showJoinInput();
    });

    this.inputContainer = this.add.container(GAME_WIDTH / 2, 240);
    this.inputContainer.setVisible(false);
    
    const inputBg = this.add.rectangle(0, 0, 250, 60, 0x333333);
    inputBg.setStrokeStyle(3, COLORS.secondary);
    
    this.roomCodeInput = this.add.text(0, 0, '____', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '48px',
      color: '#FFFFFF',
      letterSpacing: 10,
    });
    this.roomCodeInput.setOrigin(0.5);
    
    const inputLabel = this.add.text(0, 45, 'Type 4-letter code, then press ENTER', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#AAAAAA',
    });
    inputLabel.setOrigin(0.5);
    
    this.inputContainer.add([inputBg, this.roomCodeInput, inputLabel]);

    this.roomCodeText = this.add.text(GAME_WIDTH / 2, 280, '', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '64px',
      color: '#FFD700',
    });
    this.roomCodeText.setOrigin(0.5);

    this.statusText = this.add.text(GAME_WIDTH / 2, 350, 'Choose an option above', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      color: '#AAAAAA',
    });
    this.statusText.setOrigin(0.5);

    this.createCharacterSelector();
    this.createStartButton();
  }

  private createButton(x: number, y: number, text: string, color: number, callback: () => void): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    
    const bg = this.add.rectangle(0, 0, 250, 50, color);
    bg.setStrokeStyle(3, 0xFFFFFF);
    
    const label = this.add.text(0, 0, text, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '24px',
      color: '#FFFFFF',
    });
    label.setOrigin(0.5);
    
    container.add([bg, label]);
    container.setInteractive(new Phaser.Geom.Rectangle(-125, -25, 250, 50), Phaser.Geom.Rectangle.Contains);
    
    container.on('pointerover', () => {
      bg.setFillStyle(COLORS.accent);
    });
    container.on('pointerout', () => bg.setFillStyle(color));
    container.on('pointerdown', callback);
    
    return container;
  }

  private createCharacterSelector() {
    this.characterSelector = this.add.container(GAME_WIDTH / 2, 480);
    this.characterSelector.setVisible(false);

    const label = this.add.text(0, -80, 'SELECT YOUR FIGHTER', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '24px',
      color: '#FFD700',
    });
    label.setOrigin(0.5);
    this.characterSelector.add(label);

    const startX = -210;
    CHARACTERS.forEach((char, index) => {
      const x = startX + index * 140;
      
      const card = this.add.rectangle(x, 0, 120, 100, char.color);
      card.setStrokeStyle(3, index === this.myCharacter ? 0xFFFFFF : 0x666666);
      card.setInteractive();
      
      const name = this.add.text(x, 60, char.name, {
        fontFamily: 'Impact, sans-serif',
        fontSize: '14px',
        color: '#FFFFFF',
      });
      name.setOrigin(0.5);
      
      card.on('pointerdown', () => {
        this.myCharacter = index;
        this.updateCharacterSelection();
        this.socket.emit('select_character', index);
      });
      
      this.characterCards.push(card);
      this.characterSelector.add([card, name]);
    });
  }

  private updateCharacterSelection() {
    this.characterCards.forEach((card, index) => {
      card.setStrokeStyle(3, index === this.myCharacter ? 0xFFFFFF : 0x666666);
    });
  }

  private createStartButton() {
    this.startButton = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT - 100);
    this.startButton.setVisible(false);

    const bg = this.add.rectangle(0, 0, 250, 60, COLORS.primary);
    bg.setStrokeStyle(4, COLORS.secondary);

    const text = this.add.text(0, 0, 'START FIGHT!', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '28px',
      color: '#FFFFFF',
    });
    text.setOrigin(0.5);

    this.startButton.add([bg, text]);
    this.startButton.setInteractive(new Phaser.Geom.Rectangle(-125, -30, 250, 60), Phaser.Geom.Rectangle.Contains);

    this.startButton.on('pointerover', () => bg.setFillStyle(COLORS.accent));
    this.startButton.on('pointerout', () => bg.setFillStyle(COLORS.primary));
    this.startButton.on('pointerdown', () => {
      if (this.isHost && this.opponentJoined) {
        this.socket.emit('start_game', {
          p1Character: this.myCharacter,
          p2Character: this.opponentCharacter,
        });
      }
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
      if (this.socket) {
        this.socket.emit('leave_room');
        this.socket.disconnect();
      }
      this.cameras.main.fade(300, 0, 0, 0);
      this.time.delayedCall(300, () => {
        this.scene.start('ModeSelectScene');
      });
    });
  }

  private setupKeyboardInput() {
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!this.isInputMode) return;
      
      if (event.key === 'Backspace') {
        this.inputCode = this.inputCode.slice(0, -1);
        this.updateInputDisplay();
      } else if (event.key === 'Enter' && this.inputCode.length === 4) {
        this.joinRoom(this.inputCode.toUpperCase());
      } else if (/^[a-zA-Z0-9]$/.test(event.key) && this.inputCode.length < 4) {
        this.inputCode += event.key.toUpperCase();
        this.updateInputDisplay();
      }
    });
  }

  private updateInputDisplay() {
    const display = this.inputCode.padEnd(4, '_');
    this.roomCodeInput.setText(display);
  }

  private connectSocket() {
    this.socket = io(`${window.location.protocol}//${window.location.host}`, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('[Socket] Connected to server');
      this.statusText.setText('Connected! Create or join a match.');
    });

    this.socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error);
      this.statusText.setText('Connection error. Retrying...');
    });

    this.socket.on('player_joined', (data) => {
      console.log('[Socket] Player joined:', data);
      this.opponentJoined = true;
      this.statusText.setText('Opponent joined! Select your fighter and start when ready.');
      if (this.isHost) {
        this.startButton.setVisible(true);
      }
    });

    this.socket.on('opponent_character', (data) => {
      console.log('[Socket] Opponent selected character:', data);
      this.opponentCharacter = data.characterIndex;
      this.opponentReady = true;
    });

    this.socket.on('game_start', (data) => {
      console.log('[Socket] Game starting:', data);
      
      this.cameras.main.fade(300, 0, 0, 0);
      this.time.delayedCall(300, () => {
        this.scene.start('OnlineFightScene', {
          socket: this.socket,
          roomCode: this.roomCode,
          playerNum: this.playerNum,
          p1Character: data.p1Character,
          p2Character: data.p2Character,
        });
      });
    });

    this.socket.on('player_left', () => {
      console.log('[Socket] Opponent left');
      this.opponentJoined = false;
      this.opponentReady = false;
      this.statusText.setText('Opponent left. Waiting for new player...');
      this.startButton.setVisible(false);
    });

    this.socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
      this.statusText.setText('Disconnected. Reconnecting...');
    });
  }

  private createRoom() {
    this.socket.emit('create_room', (response: any) => {
      if (response.success) {
        this.roomCode = response.code;
        this.playerNum = response.playerNum;
        this.isHost = true;
        
        this.roomCodeText.setText(this.roomCode);
        this.statusText.setText('Share this code with your opponent!');
        this.characterSelector.setVisible(true);
        this.inputContainer.setVisible(false);
        this.isInputMode = false;
        
        console.log('[Socket] Room created:', this.roomCode);
      } else {
        this.statusText.setText('Error creating room. Try again.');
      }
    });
  }

  private showJoinInput() {
    this.isInputMode = true;
    this.inputCode = '';
    this.inputContainer.setVisible(true);
    this.roomCodeText.setText('');
    this.updateInputDisplay();
    this.statusText.setText('Type the 4-letter room code');
  }

  private joinRoom(code: string) {
    this.socket.emit('join_room', code, (response: any) => {
      if (response.success) {
        this.roomCode = response.code;
        this.playerNum = response.playerNum;
        this.isHost = false;
        this.opponentJoined = true;
        
        this.inputContainer.setVisible(false);
        this.isInputMode = false;
        this.roomCodeText.setText(this.roomCode);
        this.statusText.setText('Joined! Select your fighter. Waiting for host to start...');
        this.characterSelector.setVisible(true);
        
        console.log('[Socket] Joined room:', this.roomCode);
      } else {
        this.statusText.setText(`Error: ${response.error}`);
        this.inputCode = '';
        this.updateInputDisplay();
      }
    });
  }
}
