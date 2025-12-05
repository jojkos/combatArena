import Phaser from 'phaser';
import { Socket } from 'socket.io-client';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';
import { CHARACTERS, CharacterData } from '../characters';
import { Fighter } from '../entities/Fighter';

interface OnlineFightData {
  socket: Socket;
  roomCode: string;
  playerNum: number;
  p1Character: number;
  p2Character: number;
}

export class OnlineFightScene extends Phaser.Scene {
  private socket!: Socket;
  private roomCode: string = '';
  private playerNum: number = 1;
  
  private player1!: Fighter;
  private player2!: Fighter;
  private myFighter!: Fighter;
  private opponentFighter!: Fighter;
  private p1Data!: CharacterData;
  private p2Data!: CharacterData;
  private ground!: Phaser.Physics.Arcade.StaticGroup;
  
  private p1Health: number = 100;
  private p2Health: number = 100;
  private p1HealthBar!: Phaser.GameObjects.Rectangle;
  private p2HealthBar!: Phaser.GameObjects.Rectangle;
  
  private roundTimer: number = 90;
  private timerText!: Phaser.GameObjects.Text;
  private timerEvent!: Phaser.Time.TimerEvent;
  
  private p1Wins: number = 0;
  private p2Wins: number = 0;
  private currentRound: number = 1;
  private roundActive: boolean = false;
  
  private p1WinIcons: Phaser.GameObjects.Rectangle[] = [];
  private p2WinIcons: Phaser.GameObjects.Rectangle[] = [];
  
  private hitSound!: Phaser.Sound.BaseSound;
  private lastSyncTime: number = 0;
  private syncInterval: number = 50;

  constructor() {
    super({ key: 'OnlineFightScene' });
  }

  init(data: OnlineFightData) {
    this.socket = data.socket;
    this.roomCode = data.roomCode;
    this.playerNum = data.playerNum;
    this.p1Data = CHARACTERS[data.p1Character];
    this.p2Data = CHARACTERS[data.p2Character];
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.currentRound = 1;
    this.p1WinIcons = [];
    this.p2WinIcons = [];
  }

  create() {
    this.cameras.main.fadeIn(300);
    
    try {
      this.hitSound = this.sound.add('hit', { volume: 0.5 });
    } catch (e) {}
    
    this.createArena();
    this.createUI();
    this.createFighters();
    this.setupControls();
    this.setupSocketListeners();
    
    this.startRound();
  }

  private createArena() {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x1a0a0a, 0x1a0a0a, 0x0a0505, 0x0a0505, 1);
    graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    graphics.lineStyle(2, COLORS.primary, 0.3);
    for (let i = 0; i < GAME_WIDTH; i += 80) {
      graphics.lineBetween(i, 0, i, GAME_HEIGHT);
    }
    
    graphics.fillStyle(0x2a1a1a);
    graphics.fillRect(0, GAME_HEIGHT - 100, GAME_WIDTH, 100);
    
    graphics.lineStyle(4, COLORS.secondary, 0.8);
    graphics.lineBetween(0, GAME_HEIGHT - 100, GAME_WIDTH, GAME_HEIGHT - 100);
    
    this.ground = this.physics.add.staticGroup();
    const groundBody = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 50, GAME_WIDTH, 100, 0x000000, 0);
    this.ground.add(groundBody);
    
    const onlineIndicator = this.add.text(GAME_WIDTH - 20, 100, 'ONLINE', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '16px',
      color: '#00FF00',
    });
    onlineIndicator.setOrigin(1, 0);
    
    const roomText = this.add.text(GAME_WIDTH - 20, 120, `Room: ${this.roomCode}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '12px',
      color: '#888888',
    });
    roomText.setOrigin(1, 0);
  }

  private createUI() {
    this.add.rectangle(GAME_WIDTH / 2, 50, GAME_WIDTH - 100, 80, 0x000000, 0.7);
    this.add.rectangle(GAME_WIDTH / 2, 50, GAME_WIDTH - 100, 80).setStrokeStyle(2, COLORS.secondary);
    
    const healthBarWidth = 400;
    const healthBarHeight = 30;
    const healthBarY = 40;
    
    this.add.rectangle(230, healthBarY, healthBarWidth, healthBarHeight, 0x333333).setOrigin(0, 0.5);
    this.p1HealthBar = this.add.rectangle(230, healthBarY, healthBarWidth, healthBarHeight - 4, COLORS.health);
    this.p1HealthBar.setOrigin(0, 0.5);
    
    this.add.rectangle(GAME_WIDTH - 230, healthBarY, healthBarWidth, healthBarHeight, 0x333333).setOrigin(1, 0.5);
    this.p2HealthBar = this.add.rectangle(GAME_WIDTH - 230, healthBarY, healthBarWidth, healthBarHeight - 4, COLORS.health);
    this.p2HealthBar.setOrigin(1, 0.5);
    
    const p1Portrait = this.add.rectangle(120, healthBarY, 60, 60, this.p1Data.color);
    p1Portrait.setStrokeStyle(2, this.playerNum === 1 ? 0x00FF00 : 0x666666);
    this.add.text(120, 75, this.p1Data.name + (this.playerNum === 1 ? ' (YOU)' : ''), {
      fontFamily: 'Impact, sans-serif',
      fontSize: '12px',
      color: '#FFFFFF',
    }).setOrigin(0.5);
    
    const p2Portrait = this.add.rectangle(GAME_WIDTH - 120, healthBarY, 60, 60, this.p2Data.color);
    p2Portrait.setStrokeStyle(2, this.playerNum === 2 ? 0x00FF00 : 0x666666);
    this.add.text(GAME_WIDTH - 120, 75, this.p2Data.name + (this.playerNum === 2 ? ' (YOU)' : ''), {
      fontFamily: 'Impact, sans-serif',
      fontSize: '12px',
      color: '#FFFFFF',
    }).setOrigin(0.5);
    
    const timerBg = this.add.rectangle(GAME_WIDTH / 2, 45, 80, 60, COLORS.primary);
    timerBg.setStrokeStyle(3, COLORS.secondary);
    
    this.timerText = this.add.text(GAME_WIDTH / 2, 45, '90', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '40px',
      color: '#FFFFFF',
    });
    this.timerText.setOrigin(0.5);
    
    for (let i = 0; i < 2; i++) {
      const icon = this.add.rectangle(170 + i * 25, 70, 15, 15, 0x444444);
      icon.setStrokeStyle(1, COLORS.secondary);
      this.p1WinIcons.push(icon);
    }
    
    for (let i = 0; i < 2; i++) {
      const icon = this.add.rectangle(GAME_WIDTH - 170 - i * 25, 70, 15, 15, 0x444444);
      icon.setStrokeStyle(1, COLORS.secondary);
      this.p2WinIcons.push(icon);
    }
  }

  private createFighters() {
    this.player1 = new Fighter(this, 300, GAME_HEIGHT - 200, this.p1Data, 1);
    this.player2 = new Fighter(this, GAME_WIDTH - 300, GAME_HEIGHT - 200, this.p2Data, 2);
    
    this.physics.add.collider(this.player1.sprite, this.ground);
    this.physics.add.collider(this.player2.sprite, this.ground);
    
    this.player1.setOpponent(this.player2);
    this.player2.setOpponent(this.player1);
    
    this.myFighter = this.playerNum === 1 ? this.player1 : this.player2;
    this.opponentFighter = this.playerNum === 1 ? this.player2 : this.player1;
  }

  private setupControls() {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;

    keyboard.on('keydown-A', () => {
      this.myFighter.moveLeft(true);
      this.socket.emit('player_input', { type: 'move', data: { left: true } });
    });
    keyboard.on('keyup-A', () => {
      this.myFighter.moveLeft(false);
      this.socket.emit('player_input', { type: 'move', data: { left: false } });
    });
    keyboard.on('keydown-D', () => {
      this.myFighter.moveRight(true);
      this.socket.emit('player_input', { type: 'move', data: { right: true } });
    });
    keyboard.on('keyup-D', () => {
      this.myFighter.moveRight(false);
      this.socket.emit('player_input', { type: 'move', data: { right: false } });
    });
    keyboard.on('keydown-W', () => {
      this.myFighter.jump();
      this.socket.emit('player_input', { type: 'jump', data: {} });
    });
    keyboard.on('keydown-S', () => {
      this.myFighter.crouch(true);
      this.socket.emit('player_input', { type: 'crouch', data: { crouching: true } });
    });
    keyboard.on('keyup-S', () => {
      this.myFighter.crouch(false);
      this.socket.emit('player_input', { type: 'crouch', data: { crouching: false } });
    });
    keyboard.on('keydown-J', () => this.handleMyAttack('punch'));
    keyboard.on('keydown-K', () => this.handleMyAttack('kick'));
    keyboard.on('keydown-L', () => {
      this.myFighter.block(true);
      this.socket.emit('player_input', { type: 'block', data: { blocking: true } });
    });
    keyboard.on('keyup-L', () => {
      this.myFighter.block(false);
      this.socket.emit('player_input', { type: 'block', data: { blocking: false } });
    });
    keyboard.on('keydown-U', () => this.handleMyAttack('special'));

    keyboard.on('keydown-LEFT', () => {
      this.myFighter.moveLeft(true);
      this.socket.emit('player_input', { type: 'move', data: { left: true } });
    });
    keyboard.on('keyup-LEFT', () => {
      this.myFighter.moveLeft(false);
      this.socket.emit('player_input', { type: 'move', data: { left: false } });
    });
    keyboard.on('keydown-RIGHT', () => {
      this.myFighter.moveRight(true);
      this.socket.emit('player_input', { type: 'move', data: { right: true } });
    });
    keyboard.on('keyup-RIGHT', () => {
      this.myFighter.moveRight(false);
      this.socket.emit('player_input', { type: 'move', data: { right: false } });
    });
    keyboard.on('keydown-UP', () => {
      this.myFighter.jump();
      this.socket.emit('player_input', { type: 'jump', data: {} });
    });
    keyboard.on('keydown-DOWN', () => {
      this.myFighter.crouch(true);
      this.socket.emit('player_input', { type: 'crouch', data: { crouching: true } });
    });
    keyboard.on('keyup-DOWN', () => {
      this.myFighter.crouch(false);
      this.socket.emit('player_input', { type: 'crouch', data: { crouching: false } });
    });
    keyboard.on('keydown-ONE', () => this.handleMyAttack('punch'));
    keyboard.on('keydown-TWO', () => this.handleMyAttack('kick'));
    keyboard.on('keydown-THREE', () => {
      this.myFighter.block(true);
      this.socket.emit('player_input', { type: 'block', data: { blocking: true } });
    });
    keyboard.on('keyup-THREE', () => {
      this.myFighter.block(false);
      this.socket.emit('player_input', { type: 'block', data: { blocking: false } });
    });
    keyboard.on('keydown-ZERO', () => this.handleMyAttack('special'));
  }

  private setupSocketListeners() {
    this.socket.on('opponent_input', (data: any) => {
      const input = data.input;
      
      switch (input.type) {
        case 'move':
          if (input.data.left !== undefined) this.opponentFighter.moveLeft(input.data.left);
          if (input.data.right !== undefined) this.opponentFighter.moveRight(input.data.right);
          break;
        case 'jump':
          this.opponentFighter.jump();
          break;
        case 'crouch':
          this.opponentFighter.crouch(input.data.crouching);
          break;
        case 'block':
          this.opponentFighter.block(input.data.blocking);
          break;
        case 'attack':
          this.opponentFighter.attack(input.data.attackType);
          break;
      }
    });

    this.socket.on('opponent_state', (data: any) => {
      this.opponentFighter.sprite.setPosition(data.state.x, data.state.y);
    });

    this.socket.on('receive_hit', (data: any) => {
      if (data.attackerNum !== this.playerNum) {
        let damage = data.damage;
        if (this.myFighter.isBlocking) {
          damage = Math.floor(damage * 0.2);
        }
        
        if (this.playerNum === 1) {
          this.p1Health = Math.max(0, this.p1Health - damage);
          this.updateHealthBar(1);
        } else {
          this.p2Health = Math.max(0, this.p2Health - damage);
          this.updateHealthBar(2);
        }
        
        this.myFighter.takeDamage();
        this.showDamageNumber(this.playerNum, damage);
        this.playHitSound();
        
        if (this.p1Health <= 0 || this.p2Health <= 0) {
          this.endRound(this.p1Health <= 0 ? 2 : 1);
        }
      }
    });

    this.socket.on('round_result', (data: any) => {
      if (!this.roundActive) return;
      this.handleRoundEnd(data.winner);
    });

    this.socket.on('player_left', () => {
      this.roundActive = false;
      if (this.timerEvent) this.timerEvent.destroy();
      
      const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'OPPONENT LEFT', {
        fontFamily: 'Impact, sans-serif',
        fontSize: '48px',
        color: '#FF0000',
        stroke: '#000000',
        strokeThickness: 4,
      });
      text.setOrigin(0.5);
      
      this.time.delayedCall(2000, () => {
        this.scene.start('OnlineLobbyScene');
      });
    });
  }

  private handleMyAttack(attackType: 'punch' | 'kick' | 'special') {
    if (!this.roundActive) return;
    
    const attackPerformed = this.myFighter.attack(attackType);
    if (attackPerformed) {
      this.socket.emit('player_input', { type: 'attack', data: { attackType } });
      
      if (attackType !== 'special') {
        const distance = Math.abs(this.myFighter.sprite.x - this.opponentFighter.sprite.x);
        const attackRange = attackType === 'punch' ? 130 : 150;
        
        if (distance < attackRange) {
          let damage = attackType === 'punch' ? this.myFighter.data.punchDamage : this.myFighter.data.kickDamage;
          
          this.socket.emit('attack_hit', { damage, attackType });
          
          if (this.opponentFighter.isBlocking) {
            damage = Math.floor(damage * 0.2);
          }
          
          const opponentNum = this.playerNum === 1 ? 2 : 1;
          if (opponentNum === 1) {
            this.p1Health = Math.max(0, this.p1Health - damage);
            this.updateHealthBar(1);
          } else {
            this.p2Health = Math.max(0, this.p2Health - damage);
            this.updateHealthBar(2);
          }
          
          this.opponentFighter.takeDamage();
          this.showDamageNumber(opponentNum, damage);
          this.playHitSound();
          
          if (this.p1Health <= 0 || this.p2Health <= 0) {
            const winner = this.p1Health <= 0 ? 2 : 1;
            this.socket.emit('round_end', {
              winner,
              p1Health: this.p1Health,
              p2Health: this.p2Health,
            });
            this.endRound(winner);
          }
        }
      }
    }
  }

  private playHitSound() {
    try {
      if (this.hitSound) this.hitSound.play();
    } catch (e) {}
  }

  private updateHealthBar(playerNum: number) {
    const health = playerNum === 1 ? this.p1Health : this.p2Health;
    const healthBar = playerNum === 1 ? this.p1HealthBar : this.p2HealthBar;
    const maxWidth = 400;
    const newWidth = Math.max(0, (health / 100) * maxWidth);
    
    this.tweens.add({
      targets: healthBar,
      displayWidth: newWidth,
      duration: 100,
      ease: 'Power1',
    });
    
    if (health < 30) {
      healthBar.setFillStyle(COLORS.healthLow);
    } else if (health < 50) {
      healthBar.setFillStyle(0xFFAA00);
    }
  }

  private showDamageNumber(playerNum: number, damage: number) {
    const fighter = playerNum === 1 ? this.player1 : this.player2;
    const x = fighter.sprite.x;
    const y = fighter.sprite.y - 80;
    
    const damageText = this.add.text(x, y, `-${damage}`, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '36px',
      color: '#FF0000',
      stroke: '#000000',
      strokeThickness: 5,
    });
    damageText.setOrigin(0.5);
    
    this.tweens.add({
      targets: damageText,
      y: y - 60,
      alpha: 0,
      scale: 1.5,
      duration: 600,
      onComplete: () => damageText.destroy(),
    });
  }

  private startRound() {
    this.p1Health = 100;
    this.p2Health = 100;
    this.roundTimer = 90;
    this.roundActive = false;
    
    this.p1HealthBar.displayWidth = 400;
    this.p2HealthBar.displayWidth = 400;
    this.p1HealthBar.setFillStyle(COLORS.health);
    this.p2HealthBar.setFillStyle(COLORS.health);
    
    this.player1.reset(300, GAME_HEIGHT - 200);
    this.player2.reset(GAME_WIDTH - 300, GAME_HEIGHT - 200);
    
    const roundText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50, `ROUND ${this.currentRound}`, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '72px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    });
    roundText.setOrigin(0.5);
    roundText.setAlpha(0);
    
    this.tweens.add({
      targets: roundText,
      alpha: 1,
      scale: { from: 0.5, to: 1 },
      duration: 500,
      onComplete: () => {
        this.time.delayedCall(1000, () => {
          roundText.destroy();
          
          const fightText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'FIGHT!', {
            fontFamily: 'Impact, sans-serif',
            fontSize: '96px',
            color: '#FF4500',
            stroke: '#000000',
            strokeThickness: 8,
          });
          fightText.setOrigin(0.5);
          
          this.tweens.add({
            targets: fightText,
            scale: { from: 0.5, to: 1.5 },
            alpha: { from: 1, to: 0 },
            duration: 800,
            onComplete: () => {
              fightText.destroy();
              this.roundActive = true;
              this.startTimer();
            }
          });
        });
      }
    });
  }

  private startTimer() {
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: () => {
        this.roundTimer--;
        this.timerText.setText(this.roundTimer.toString());
        
        if (this.roundTimer <= 10) {
          this.timerText.setColor('#FF0000');
        }
        
        if (this.roundTimer <= 0) {
          const winner = this.p1Health > this.p2Health ? 1 : (this.p2Health > this.p1Health ? 2 : 0);
          if (this.playerNum === 1) {
            this.socket.emit('round_end', {
              winner,
              p1Health: this.p1Health,
              p2Health: this.p2Health,
            });
          }
          this.endRound(winner);
        }
      },
      loop: true,
    });
  }

  private endRound(winner: number) {
    if (!this.roundActive) return;
    this.handleRoundEnd(winner);
  }

  private handleRoundEnd(winner: number) {
    this.roundActive = false;
    if (this.timerEvent) this.timerEvent.destroy();
    
    if (winner === 1) {
      this.p1Wins++;
      if (this.p1Wins <= 2 && this.p1WinIcons[this.p1Wins - 1]) {
        this.p1WinIcons[this.p1Wins - 1].setFillStyle(COLORS.secondary);
      }
    } else if (winner === 2) {
      this.p2Wins++;
      if (this.p2Wins <= 2 && this.p2WinIcons[this.p2Wins - 1]) {
        this.p2WinIcons[this.p2Wins - 1].setFillStyle(COLORS.secondary);
      }
    }
    
    const winnerName = winner === 1 ? this.p1Data.name : (winner === 2 ? this.p2Data.name : 'DRAW');
    const resultText = winner === 0 ? 'DRAW!' : `${winnerName} WINS!`;
    
    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, resultText, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '64px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    });
    text.setOrigin(0.5);
    
    this.time.delayedCall(2000, () => {
      text.destroy();
      
      if (this.p1Wins >= 2 || this.p2Wins >= 2) {
        const matchWinner = this.p1Wins >= 2 ? 1 : 2;
        const youWon = matchWinner === this.playerNum;
        
        const victoryText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, youWon ? 'YOU WIN!' : 'YOU LOSE!', {
          fontFamily: 'Impact, sans-serif',
          fontSize: '72px',
          color: youWon ? '#00FF00' : '#FF0000',
          stroke: '#000000',
          strokeThickness: 6,
        });
        victoryText.setOrigin(0.5);
        
        this.time.delayedCall(3000, () => {
          this.socket.emit('leave_room');
          this.scene.start('OnlineLobbyScene');
        });
      } else {
        this.currentRound++;
        this.timerText.setColor('#FFFFFF');
        this.startRound();
      }
    });
  }

  update() {
    if (this.roundActive) {
      this.player1.update();
      this.player2.update();
      
      if (this.player1.sprite.x > this.player2.sprite.x) {
        this.player1.setFacing(-1);
        this.player2.setFacing(1);
      } else {
        this.player1.setFacing(1);
        this.player2.setFacing(-1);
      }
      
      this.myFighter.updateProjectiles(this.opponentFighter, (damage, blocked) => {
        this.socket.emit('attack_hit', { damage, attackType: 'special' });
        
        if (blocked) damage = Math.floor(damage * 0.2);
        
        const opponentNum = this.playerNum === 1 ? 2 : 1;
        if (opponentNum === 1) {
          this.p1Health = Math.max(0, this.p1Health - damage);
          this.updateHealthBar(1);
        } else {
          this.p2Health = Math.max(0, this.p2Health - damage);
          this.updateHealthBar(2);
        }
        
        this.opponentFighter.takeDamage();
        this.showDamageNumber(opponentNum, damage);
        this.playHitSound();
        
        if (this.p1Health <= 0 || this.p2Health <= 0) {
          const winner = this.p1Health <= 0 ? 2 : 1;
          this.socket.emit('round_end', { winner, p1Health: this.p1Health, p2Health: this.p2Health });
          this.endRound(winner);
        }
      });
      
      const now = Date.now();
      if (now - this.lastSyncTime > this.syncInterval) {
        this.socket.emit('player_state', {
          x: this.myFighter.sprite.x,
          y: this.myFighter.sprite.y,
          health: this.playerNum === 1 ? this.p1Health : this.p2Health,
          blocking: this.myFighter.isBlocking,
        });
        this.lastSyncTime = now;
      }
    }
  }
}
