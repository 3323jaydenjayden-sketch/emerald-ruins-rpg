// 玩家角色狀態、移動碰撞、揮劍判定、升級與背包系統
import { POTION_HEAL_RATIO, POTION_MIN_HEAL, TILE_SIZE, WEAPONS } from './config.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 28.5 * TILE_SIZE;
    this.y = 48.2 * TILE_SIZE;
    this.spawnX = 28.5 * TILE_SIZE;
    this.spawnY = 48.2 * TILE_SIZE;
    this.facing = 'up';
    this.speed = 76;
    this.radius = 4.6;

    // 輕量 RPG 屬性
    this.level = 1;
    this.exp = 0;
    this.nextExp = 35;
    this.maxHp = 48;
    this.hp = 48;
    this.baseAtk = 6;
    this.weaponIndex = 0;
    this.coins = 0;
    this.keys = 0;
    this.potions = 2;

    // 動作與受擊狀態
    this.moving = false;
    this.animTime = 0;
    this.attackTimer = 0;
    this.attackDuration = 0.2;
    this.attackCooldown = 0;
    this.slashFlip = 1;
    this.attackHitIds = new Set();
    this.invuln = 0;
    this.knockVx = 0;
    this.knockVy = 0;
  }

  getWeapon() {
    return WEAPONS[this.weaponIndex] || WEAPONS[0];
  }

  getAtk() {
    return this.baseAtk + this.getWeapon().bonus;
  }

  getFacingVector() {
    if (this.facing === 'up') return { x: 0, y: -1 };
    if (this.facing === 'down') return { x: 0, y: 1 };
    if (this.facing === 'left') return { x: -1, y: 0 };
    return { x: 1, y: 0 };
  }

  getFrontTile() {
    const dir = this.getFacingVector();
    return {
      tx: Math.floor((this.x + dir.x * 13) / TILE_SIZE),
      ty: Math.floor((this.y + dir.y * 13) / TILE_SIZE),
    };
  }

  getStandingTile() {
    return {
      tx: Math.floor(this.x / TILE_SIZE),
      ty: Math.floor(this.y / TILE_SIZE),
    };
  }

  startAttack() {
    if (this.attackCooldown > 0) return false;
    this.attackTimer = this.attackDuration;
    this.attackCooldown = 0.26;
    this.slashFlip *= -1;
    this.attackHitIds.clear();
    return true;
  }

  update(dt, inputVec, map) {
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    // 擊退阻尼
    const hasKnock = Math.hypot(this.knockVx, this.knockVy) > 4;
    if (hasKnock) {
      this._moveWithSlide(this.knockVx * dt, this.knockVy * dt, map);
      const damp = Math.pow(0.002, dt);
      this.knockVx *= damp;
      this.knockVy *= damp;
    }

    const len = Math.hypot(inputVec.x, inputVec.y);
    if (len > 0.05) {
      const nx = inputVec.x / len;
      const ny = inputVec.y / len;
      // 更新面向
      if (Math.abs(nx) >= Math.abs(ny)) {
        this.facing = nx > 0 ? 'right' : 'left';
      } else {
        this.facing = ny > 0 ? 'down' : 'up';
      }
      // 揮劍時略微減速以增加打擊重量感
      const speedMul = this.attackTimer > 0 ? 0.55 : 1;
      this._moveWithSlide(nx * this.speed * speedMul * dt, ny * this.speed * speedMul * dt, map);
      this.moving = true;
      this.animTime += dt;
    } else {
      this.moving = false;
    }
  }

  _moveWithSlide(dx, dy, map) {
    if (dx !== 0 && map.isWalkablePoint(this.x + dx, this.y, this.radius)) {
      this.x += dx;
    }
    if (dy !== 0 && map.isWalkablePoint(this.x, this.y + dy, this.radius)) {
      this.y += dy;
    }
  }

  gainExp(amount) {
    this.exp += amount;
    let leveled = 0;
    while (this.exp >= this.nextExp) {
      this.exp -= this.nextExp;
      this.level += 1;
      this.nextExp = Math.round(this.nextExp * 1.42 + 12);
      this.maxHp += 10;
      this.baseAtk += 2;
      this.hp = this.maxHp;
      leveled += 1;
    }
    return leveled;
  }

  usePotion() {
    if (this.potions <= 0 || this.hp >= this.maxHp) return 0;
    this.potions -= 1;
    const healAmount = Math.max(POTION_MIN_HEAL, Math.round(this.maxHp * POTION_HEAL_RATIO));
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + healAmount);
    return this.hp - before;
  }

  equipIfStronger(index) {
    if (index > this.weaponIndex && index < WEAPONS.length) {
      this.weaponIndex = index;
      return WEAPONS[index];
    }
    return null;
  }

  takeDamage(amount, fromX, fromY) {
    if (this.invuln > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invuln = 0.85;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    this.knockVx = (dx / dist) * 145;
    this.knockVy = (dy / dist) * 145;
    return true;
  }

  respawnAtCamp() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.hp = this.maxHp;
    this.facing = 'up';
    this.invuln = 1.0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.attackTimer = 0;
  }

  serialize() {
    return {
      x: this.x,
      y: this.y,
      facing: this.facing,
      level: this.level,
      exp: this.exp,
      nextExp: this.nextExp,
      maxHp: this.maxHp,
      hp: this.hp,
      baseAtk: this.baseAtk,
      weaponIndex: this.weaponIndex,
      coins: this.coins,
      keys: this.keys,
      potions: this.potions,
    };
  }

  deserialize(data) {
    if (!data) return;
    if (Number.isFinite(data.x)) this.x = data.x;
    if (Number.isFinite(data.y)) this.y = data.y;
    if (data.facing) this.facing = data.facing;
    if (Number.isFinite(data.level)) this.level = data.level;
    if (Number.isFinite(data.exp)) this.exp = data.exp;
    if (Number.isFinite(data.nextExp)) this.nextExp = data.nextExp;
    if (Number.isFinite(data.maxHp)) this.maxHp = data.maxHp;
    if (Number.isFinite(data.hp)) this.hp = Math.min(this.maxHp, Math.max(1, data.hp));
    if (Number.isFinite(data.baseAtk)) this.baseAtk = data.baseAtk;
    if (Number.isFinite(data.weaponIndex)) this.weaponIndex = data.weaponIndex;
    if (Number.isFinite(data.coins)) this.coins = data.coins;
    if (Number.isFinite(data.keys)) this.keys = data.keys;
    if (Number.isFinite(data.potions)) this.potions = data.potions;
  }
}
