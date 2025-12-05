import Phaser from 'phaser';
import { CharacterData } from '../characters';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

export interface ProjectileData {
  sprite: Phaser.GameObjects.Arc;
  glow: Phaser.GameObjects.Arc;
  direction: number;
  damage: number;
  playerNum: number;
}

export class Fighter {
  public sprite: Phaser.Physics.Arcade.Sprite;
  public data: CharacterData;
  public isBlocking: boolean = false;
  public activeProjectiles: ProjectileData[] = [];
  
  private scene: Phaser.Scene;
  private playerNum: number;
  private movingLeft: boolean = false;
  private movingRight: boolean = false;
  private isCrouching: boolean = false;
  private isAttacking: boolean = false;
  private facing: number = 1;
  private opponent: Fighter | null = null;
  
  private body!: Phaser.GameObjects.Rectangle;
  private head!: Phaser.GameObjects.Rectangle;
  private armLeft!: Phaser.GameObjects.Rectangle;
  private armRight!: Phaser.GameObjects.Rectangle;
  private legLeft!: Phaser.GameObjects.Rectangle;
  private legRight!: Phaser.GameObjects.Rectangle;
  private blockIndicator!: Phaser.GameObjects.Rectangle;
  
  private originalY: number;
  private attackCooldown: boolean = false;
  private lastAttackTime: number = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, data: CharacterData, playerNum: number) {
    this.scene = scene;
    this.data = data;
    this.playerNum = playerNum;
    this.originalY = y;
    this.facing = playerNum === 1 ? 1 : -1;
    
    this.sprite = scene.physics.add.sprite(x, y, '');
    this.sprite.setVisible(false);
    this.sprite.setSize(60, 120);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setBounce(0);
    this.sprite.setDragX(800);
    
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setOffset(0, 0);
    
    this.createVisuals();
    
    console.log(`[Fighter] Created Player ${playerNum}: ${data.name}`);
  }

  private createVisuals() {
    const x = this.sprite.x;
    const y = this.sprite.y;
    
    this.body = this.scene.add.rectangle(x, y, 50, 70, this.data.color);
    this.body.setStrokeStyle(2, 0x000000);
    
    this.head = this.scene.add.rectangle(x, y - 50, 30, 30, this.data.color);
    this.head.setStrokeStyle(2, 0x000000);
    
    this.armLeft = this.scene.add.rectangle(x - 30, y - 10, 15, 40, this.data.color);
    this.armLeft.setStrokeStyle(2, 0x000000);
    
    this.armRight = this.scene.add.rectangle(x + 30, y - 10, 15, 40, this.data.color);
    this.armRight.setStrokeStyle(2, 0x000000);
    
    this.legLeft = this.scene.add.rectangle(x - 12, y + 55, 18, 50, this.data.color);
    this.legLeft.setStrokeStyle(2, 0x000000);
    
    this.legRight = this.scene.add.rectangle(x + 12, y + 55, 18, 50, this.data.color);
    this.legRight.setStrokeStyle(2, 0x000000);
    
    this.blockIndicator = this.scene.add.rectangle(x, y - 70, 60, 10, 0x00AAFF);
    this.blockIndicator.setVisible(false);
  }

  setOpponent(opponent: Fighter) {
    this.opponent = opponent;
  }

  setFacing(dir: number) {
    this.facing = dir;
  }

  moveLeft(isMoving: boolean) {
    this.movingLeft = isMoving;
  }

  moveRight(isMoving: boolean) {
    this.movingRight = isMoving;
  }

  jump() {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down || body.touching.down) {
      this.sprite.setVelocityY(-this.data.jumpPower);
      console.log(`[Fighter] Player ${this.playerNum} jumped`);
    }
  }

  crouch(isCrouching: boolean) {
    this.isCrouching = isCrouching;
  }

  block(isBlocking: boolean) {
    this.isBlocking = isBlocking;
    this.blockIndicator.setVisible(isBlocking);
    if (isBlocking) {
      console.log(`[Fighter] Player ${this.playerNum} blocking`);
    }
  }

  attack(type: 'punch' | 'kick' | 'special'): boolean {
    if (this.isAttacking || this.attackCooldown || this.isBlocking) {
      return false;
    }
    
    const now = Date.now();
    this.isAttacking = true;
    this.attackCooldown = true;
    this.lastAttackTime = now;
    
    let cooldown = 0;
    
    console.log(`[Fighter] Player ${this.playerNum} attacks: ${type}`);
    
    if (type === 'punch') {
      cooldown = this.data.punchSpeed;
      this.animatePunch();
    } else if (type === 'kick') {
      cooldown = this.data.kickSpeed;
      this.animateKick();
    } else if (type === 'special') {
      cooldown = 600;
      this.fireProjectile();
    }
    
    this.scene.time.delayedCall(cooldown * 0.4, () => {
      this.isAttacking = false;
    });
    
    this.scene.time.delayedCall(cooldown, () => {
      this.attackCooldown = false;
    });
    
    return true;
  }

  private animatePunch() {
    const arm = this.facing === 1 ? this.armRight : this.armLeft;
    const startX = arm.x;
    
    this.scene.tweens.add({
      targets: arm,
      x: startX + (this.facing * 45),
      duration: this.data.punchSpeed * 0.25,
      yoyo: true,
      ease: 'Power2',
    });
    
    const punchEffect = this.scene.add.circle(
      this.sprite.x + (this.facing * 75),
      this.sprite.y - 20,
      20,
      0xFFFF00,
      0.9
    );
    
    this.scene.tweens.add({
      targets: punchEffect,
      scale: 2,
      alpha: 0,
      duration: 150,
      onComplete: () => punchEffect.destroy(),
    });
  }

  private animateKick() {
    const leg = this.facing === 1 ? this.legRight : this.legLeft;
    const startX = leg.x;
    const startAngle = leg.angle;
    
    this.scene.tweens.add({
      targets: leg,
      x: startX + (this.facing * 35),
      angle: this.facing * 60,
      duration: this.data.kickSpeed * 0.25,
      yoyo: true,
      ease: 'Power2',
      onComplete: () => {
        leg.angle = startAngle;
      }
    });
    
    const kickEffect = this.scene.add.ellipse(
      this.sprite.x + (this.facing * 65),
      this.sprite.y + 30,
      50,
      25,
      0xFF8800,
      0.9
    );
    
    this.scene.tweens.add({
      targets: kickEffect,
      scaleX: 2.5,
      alpha: 0,
      duration: 200,
      onComplete: () => kickEffect.destroy(),
    });
  }

  private fireProjectile() {
    const startX = this.sprite.x + (this.facing * 60);
    const startY = this.sprite.y - 20;
    
    const projectile = this.scene.add.circle(
      startX,
      startY,
      28,
      this.data.color,
      1
    );
    projectile.setStrokeStyle(4, 0xFFFFFF);
    
    const glow = this.scene.add.circle(
      startX,
      startY,
      40,
      this.data.color,
      0.4
    );
    
    const projectileData: ProjectileData = {
      sprite: projectile,
      glow: glow,
      direction: this.facing,
      damage: this.data.specialDamage,
      playerNum: this.playerNum,
    };
    
    this.activeProjectiles.push(projectileData);
    
    this.scene.tweens.add({
      targets: this.body,
      scaleX: 1.3,
      duration: 80,
      yoyo: true,
    });
    
    console.log(`[Fighter] Player ${this.playerNum} fired projectile`);
  }

  updateProjectiles(opponent: Fighter, onHit: (damage: number, blocked: boolean) => void) {
    const projectilesToRemove: number[] = [];
    
    this.activeProjectiles.forEach((proj, index) => {
      const speed = 12;
      proj.sprite.x += speed * proj.direction;
      proj.glow.x += speed * proj.direction;
      
      if (proj.sprite.x < -50 || proj.sprite.x > GAME_WIDTH + 50) {
        projectilesToRemove.push(index);
        return;
      }
      
      const distance = Math.abs(proj.sprite.x - opponent.sprite.x);
      const yDistance = Math.abs(proj.sprite.y - opponent.sprite.y);
      
      if (distance < 60 && yDistance < 80) {
        let damage = proj.damage;
        const blocked = opponent.isBlocking;
        
        if (blocked) {
          damage = Math.floor(damage * 0.2);
        }
        
        onHit(damage, blocked);
        projectilesToRemove.push(index);
        
        const explosion = this.scene.add.circle(
          proj.sprite.x,
          proj.sprite.y,
          15,
          this.data.color,
          1
        );
        this.scene.tweens.add({
          targets: explosion,
          scale: 5,
          alpha: 0,
          duration: 250,
          onComplete: () => explosion.destroy(),
        });
        
        console.log(`[Fighter] Projectile hit! Damage: ${damage}, Blocked: ${blocked}`);
      }
    });
    
    for (let i = projectilesToRemove.length - 1; i >= 0; i--) {
      const idx = projectilesToRemove[i];
      this.activeProjectiles[idx].sprite.destroy();
      this.activeProjectiles[idx].glow.destroy();
      this.activeProjectiles.splice(idx, 1);
    }
  }

  takeDamage() {
    this.scene.tweens.add({
      targets: [this.body, this.head, this.armLeft, this.armRight, this.legLeft, this.legRight],
      alpha: 0.2,
      duration: 60,
      yoyo: true,
      repeat: 3,
    });
    
    const knockback = this.facing === 1 ? 150 : -150;
    this.sprite.setVelocityX(-knockback);
    
    this.scene.cameras.main.shake(80, 0.008);
  }

  reset(x: number, y: number) {
    this.sprite.setPosition(x, y);
    this.sprite.setVelocity(0, 0);
    this.movingLeft = false;
    this.movingRight = false;
    this.isCrouching = false;
    this.isBlocking = false;
    this.isAttacking = false;
    this.attackCooldown = false;
    this.blockIndicator.setVisible(false);
    this.facing = this.playerNum === 1 ? 1 : -1;
    
    this.body.setAlpha(1);
    this.head.setAlpha(1);
    this.armLeft.setAlpha(1);
    this.armRight.setAlpha(1);
    this.legLeft.setAlpha(1);
    this.legRight.setAlpha(1);
    
    this.body.setScale(1, 1);
    this.head.setScale(1, 1);
    
    this.activeProjectiles.forEach(proj => {
      proj.sprite.destroy();
      proj.glow.destroy();
    });
    this.activeProjectiles = [];
  }

  update() {
    if (this.isBlocking) {
      this.sprite.setVelocityX(0);
    } else if (this.movingLeft && !this.movingRight) {
      this.sprite.setVelocityX(-this.data.speed);
    } else if (this.movingRight && !this.movingLeft) {
      this.sprite.setVelocityX(this.data.speed);
    }
    
    const x = this.sprite.x;
    const y = this.sprite.y;
    
    const crouchOffset = this.isCrouching ? 20 : 0;
    const crouchScale = this.isCrouching ? 0.7 : 1;
    
    this.body.setPosition(x, y + crouchOffset);
    this.body.setScale(1, crouchScale);
    
    this.head.setPosition(x, y - 50 + crouchOffset);
    
    this.armLeft.setPosition(x - 30 * this.facing, y - 10 + crouchOffset);
    this.armRight.setPosition(x + 30 * this.facing, y - 10 + crouchOffset);
    
    this.legLeft.setPosition(x - 12, y + 55);
    this.legRight.setPosition(x + 12, y + 55);
    
    this.blockIndicator.setPosition(x, y - 80 + crouchOffset);
    
    if (this.sprite.x < 80) {
      this.sprite.x = 80;
    } else if (this.sprite.x > GAME_WIDTH - 80) {
      this.sprite.x = GAME_WIDTH - 80;
    }
  }
}
