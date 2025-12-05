import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config';
import { CharacterData } from '../characters';
import { Fighter } from '../entities/Fighter';

interface FightData {
  p1Character: CharacterData;
  p2Character: CharacterData;
}

export class FightScene extends Phaser.Scene {
  private player1!: Fighter;
  private player2!: Fighter;
  private p1Data!: CharacterData;
  private p2Data!: CharacterData;
  private ground!: Phaser.Physics.Arcade.StaticGroup;
  
  private p1Health: number = 100;
  private p2Health: number = 100;
  private p1HealthBar!: Phaser.GameObjects.Rectangle;
  private p2HealthBar!: Phaser.GameObjects.Rectangle;
  private p1HealthBg!: Phaser.GameObjects.Rectangle;
  private p2HealthBg!: Phaser.GameObjects.Rectangle;
  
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

  constructor() {
    super({ key: 'FightScene' });
  }

  init(data: FightData) {
    this.p1Data = data.p1Character;
    this.p2Data = data.p2Character;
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
    } catch (e) {
      console.log('Sound not loaded');
    }
    
    this.createArena();
    this.createUI();
    this.createFighters();
    this.setupControls();
    
    console.log('[FightScene] Scene created, starting round...');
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
    
    const leftPillar = this.add.rectangle(50, GAME_HEIGHT - 250, 40, 300, 0x3a2020);
    leftPillar.setStrokeStyle(2, COLORS.secondary);
    
    const rightPillar = this.add.rectangle(GAME_WIDTH - 50, GAME_HEIGHT - 250, 40, 300, 0x3a2020);
    rightPillar.setStrokeStyle(2, COLORS.secondary);
  }

  private createUI() {
    this.add.rectangle(GAME_WIDTH / 2, 50, GAME_WIDTH - 100, 80, 0x000000, 0.7);
    this.add.rectangle(GAME_WIDTH / 2, 50, GAME_WIDTH - 100, 80).setStrokeStyle(2, COLORS.secondary);
    
    const healthBarWidth = 400;
    const healthBarHeight = 30;
    const healthBarY = 40;
    
    this.p1HealthBg = this.add.rectangle(230, healthBarY, healthBarWidth, healthBarHeight, 0x333333);
    this.p1HealthBg.setOrigin(0, 0.5);
    this.p1HealthBar = this.add.rectangle(230, healthBarY, healthBarWidth, healthBarHeight - 4, COLORS.health);
    this.p1HealthBar.setOrigin(0, 0.5);
    
    this.p2HealthBg = this.add.rectangle(GAME_WIDTH - 230, healthBarY, healthBarWidth, healthBarHeight, 0x333333);
    this.p2HealthBg.setOrigin(1, 0.5);
    this.p2HealthBar = this.add.rectangle(GAME_WIDTH - 230, healthBarY, healthBarWidth, healthBarHeight - 4, COLORS.health);
    this.p2HealthBar.setOrigin(1, 0.5);
    
    const p1Portrait = this.add.rectangle(120, healthBarY, 60, 60, this.p1Data.color);
    p1Portrait.setStrokeStyle(2, 0x00FF00);
    const p1Name = this.add.text(120, 75, this.p1Data.name, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '14px',
      color: '#FFFFFF',
    });
    p1Name.setOrigin(0.5);
    
    const p2Portrait = this.add.rectangle(GAME_WIDTH - 120, healthBarY, 60, 60, this.p2Data.color);
    p2Portrait.setStrokeStyle(2, 0x0088FF);
    const p2Name = this.add.text(GAME_WIDTH - 120, 75, this.p2Data.name, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '14px',
      color: '#FFFFFF',
    });
    p2Name.setOrigin(0.5);
    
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
  }

  private setupControls() {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;

    keyboard.on('keydown-A', () => this.player1.moveLeft(true));
    keyboard.on('keyup-A', () => this.player1.moveLeft(false));
    keyboard.on('keydown-D', () => this.player1.moveRight(true));
    keyboard.on('keyup-D', () => this.player1.moveRight(false));
    keyboard.on('keydown-W', () => this.player1.jump());
    keyboard.on('keydown-S', () => this.player1.crouch(true));
    keyboard.on('keyup-S', () => this.player1.crouch(false));
    keyboard.on('keydown-J', () => this.handleAttack(1, 'punch'));
    keyboard.on('keydown-K', () => this.handleAttack(1, 'kick'));
    keyboard.on('keydown-L', () => this.player1.block(true));
    keyboard.on('keyup-L', () => this.player1.block(false));
    keyboard.on('keydown-U', () => this.handleAttack(1, 'special'));

    keyboard.on('keydown-LEFT', () => this.player2.moveLeft(true));
    keyboard.on('keyup-LEFT', () => this.player2.moveLeft(false));
    keyboard.on('keydown-RIGHT', () => this.player2.moveRight(true));
    keyboard.on('keyup-RIGHT', () => this.player2.moveRight(false));
    keyboard.on('keydown-UP', () => this.player2.jump());
    keyboard.on('keydown-DOWN', () => this.player2.crouch(true));
    keyboard.on('keyup-DOWN', () => this.player2.crouch(false));
    keyboard.on('keydown-ONE', () => this.handleAttack(2, 'punch'));
    keyboard.on('keydown-TWO', () => this.handleAttack(2, 'kick'));
    keyboard.on('keydown-THREE', () => this.player2.block(true));
    keyboard.on('keyup-THREE', () => this.player2.block(false));
    keyboard.on('keydown-ZERO', () => this.handleAttack(2, 'special'));
    
    console.log('[FightScene] Controls setup complete');
  }

  private handleAttack(playerNum: number, attackType: 'punch' | 'kick' | 'special') {
    if (!this.roundActive) {
      console.log('[FightScene] Attack ignored - round not active');
      return;
    }
    
    const attacker = playerNum === 1 ? this.player1 : this.player2;
    const defender = playerNum === 1 ? this.player2 : this.player1;
    
    const attackPerformed = attacker.attack(attackType);
    
    if (attackPerformed && attackType !== 'special') {
      const distance = Math.abs(attacker.sprite.x - defender.sprite.x);
      const attackRange = attackType === 'punch' ? 130 : 150;
      
      console.log(`[FightScene] P${playerNum} ${attackType} - Distance: ${distance.toFixed(0)}, Range: ${attackRange}`);
      
      if (distance < attackRange) {
        let damage = attackType === 'punch' ? attacker.data.punchDamage : attacker.data.kickDamage;
        
        if (defender.isBlocking) {
          damage = Math.floor(damage * 0.2);
          console.log(`[FightScene] Attack blocked! Reduced damage: ${damage}`);
        }
        
        this.applyDamage(playerNum === 1 ? 2 : 1, damage);
        defender.takeDamage();
        this.playHitSound();
      } else {
        console.log(`[FightScene] Attack missed - out of range`);
      }
    }
  }

  private playHitSound() {
    try {
      if (this.hitSound) this.hitSound.play();
    } catch (e) {}
  }

  private applyDamage(playerNum: number, damage: number) {
    console.log(`[FightScene] Applying ${damage} damage to Player ${playerNum}`);
    
    if (playerNum === 1) {
      this.p1Health = Math.max(0, this.p1Health - damage);
      this.updateHealthBar(1);
      console.log(`[FightScene] P1 Health: ${this.p1Health}`);
    } else {
      this.p2Health = Math.max(0, this.p2Health - damage);
      this.updateHealthBar(2);
      console.log(`[FightScene] P2 Health: ${this.p2Health}`);
    }
    
    this.showDamageNumber(playerNum, damage);
    
    if (this.p1Health <= 0 || this.p2Health <= 0) {
      const winner = this.p1Health <= 0 ? 2 : 1;
      console.log(`[FightScene] KO! Player ${winner} wins the round`);
      this.endRound(winner);
    }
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
    const x = playerNum === 1 ? this.player1.sprite.x : this.player2.sprite.x;
    const y = (playerNum === 1 ? this.player1.sprite.y : this.player2.sprite.y) - 80;
    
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
    
    console.log(`[FightScene] Starting Round ${this.currentRound}`);
    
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
              console.log('[FightScene] Round active - FIGHT!');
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
          console.log(`[FightScene] Time out! Winner by health: Player ${winner}`);
          this.endRound(winner);
        }
      },
      loop: true,
    });
  }

  private endRound(winner: number) {
    if (!this.roundActive) return;
    
    this.roundActive = false;
    if (this.timerEvent) this.timerEvent.destroy();
    
    console.log(`[FightScene] Round ended - Winner: Player ${winner}`);
    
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
    
    console.log(`[FightScene] Score: P1 ${this.p1Wins} - P2 ${this.p2Wins}`);
    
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
        console.log(`[FightScene] Match over! Final winner: Player ${this.p1Wins >= 2 ? 1 : 2}`);
        this.scene.start('VictoryScene', {
          winner: this.p1Wins >= 2 ? 1 : 2,
          winnerData: this.p1Wins >= 2 ? this.p1Data : this.p2Data,
          p1Wins: this.p1Wins,
          p2Wins: this.p2Wins,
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
      
      this.player1.updateProjectiles(this.player2, (damage, blocked) => {
        if (blocked) {
          damage = Math.floor(damage * 0.2);
        }
        this.applyDamage(2, damage);
        this.player2.takeDamage();
        this.playHitSound();
      });
      
      this.player2.updateProjectiles(this.player1, (damage, blocked) => {
        if (blocked) {
          damage = Math.floor(damage * 0.2);
        }
        this.applyDamage(1, damage);
        this.player1.takeDamage();
        this.playHitSound();
      });
    }
  }
}
