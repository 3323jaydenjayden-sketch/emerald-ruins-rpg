// 即時戰鬥系統：怪物 AI、Boss 階段攻擊、擊退、粒子特效、浮動數字與螢幕震動
import { audio } from './audio.js';
import { ENEMY_TYPES, TILE_SIZE, WEAPONS } from './config.js';

export class CombatSystem {
  constructor() {
    this.particles = [];
    this.floatTexts = [];
    this.shakeTime = 0;
    this.shakePower = 0;
    this.hitstop = 0;
  }

  resetEffects() {
    this.particles = [];
    this.floatTexts = [];
    this.shakeTime = 0;
    this.shakePower = 0;
    this.hitstop = 0;
  }

  addShake(power, duration = 0.14) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  spawnFloatText(x, y, text, color = '#ffffff', size = 8) {
    this.floatTexts.push({
      x,
      y,
      text: String(text),
      color,
      size,
      life: 0.72,
      maxLife: 0.72,
      vy: -24,
    });
  }

  spawnBurst(x, y, color, count = 8, speed = 48) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: Math.random() < 0.4 ? 2.5 : 1.5,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.45,
      });
    }
  }

  updateEffects(dt) {
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakePower = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const mag = this.shakePower * Math.min(1, this.shakeTime / 0.12);
    return {
      x: (Math.random() * 2 - 1) * mag,
      y: (Math.random() * 2 - 1) * mag,
    };
  }

  checkPlayerSwordHits(player, enemies, map, callbacks) {
    if (player.attackTimer <= 0) return;

    const weapon = WEAPONS[player.weaponIndex] || WEAPONS[0];
    const dir = player.getFacingVector();
    const reach = weapon.range + 5;
    const baseAngle = Math.atan2(dir.y, dir.x);

    for (const enemy of enemies) {
      if (!enemy.alive || player.attackHitIds.has(enemy.id)) continue;
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + enemy.radius) continue;

      // 判定揮劍扇形範圍（貼身也算命中，手機操作手感更佳）
      if (dist > enemy.radius + 7) {
        const ang = Math.atan2(dy, dx);
        let diff = ang - baseAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > 1.25) continue;
      }

      player.attackHitIds.add(enemy.id);

      const crit = Math.random() < 0.18;
      const rawAtk = player.getAtk();
      const variance = Math.floor(Math.random() * 3) - 1;
      const dmg = Math.max(1, Math.round((rawAtk + variance) * (crit ? 1.5 : 1)));

      enemy.hp = Math.max(0, enemy.hp - dmg);
      enemy.hitFlash = 0.14;
      const pushDist = dist || 1;
      const knockStrength = enemy.isBoss ? 55 : 130;
      enemy.knockVx = (dx / pushDist) * knockStrength;
      enemy.knockVy = (dy / pushDist) * knockStrength;

      this.spawnFloatText(
        enemy.x + (Math.random() * 8 - 4),
        enemy.y - enemy.radius - 4,
        crit ? `${dmg}!` : dmg,
        crit ? '#ffea66' : '#ffffff',
        crit ? 9 : 8
      );
      this.spawnBurst(
        enemy.x,
        enemy.y,
        crit ? '#ffe875' : weapon.spark || '#d8f5d6',
        crit ? 12 : 8,
        crit ? 62 : 54
      );
      this.addShake(crit ? 2.8 : 1.6, 0.1);
      audio.enemyHit();

      if (enemy.hp <= 0) {
        enemy.alive = false;
        this.hitstop = enemy.isBoss ? 0.1 : 0.032;
        this.spawnBurst(enemy.x, enemy.y, enemy.isBoss ? '#f5cf6b' : '#7df2b2', enemy.isBoss ? 28 : 12, 72);
        this.addShake(enemy.isBoss ? 6 : 2.6, enemy.isBoss ? 0.45 : 0.16);
        audio.enemyDie();

        player.coins += enemy.coins;
        const leveled = player.gainExp(enemy.exp);
        this.spawnFloatText(enemy.x, enemy.y - 8, `+${enemy.exp}EXP`, '#ffe073', 7);

        if (leveled > 0) {
          audio.levelUp();
          this.spawnBurst(player.x, player.y, '#ffdf5c', 18, 68);
          this.spawnFloatText(player.x, player.y - 16, `LV ${player.level}!`, '#fff385', 9);
          callbacks.onLevelUp?.(player.level);
        }

        if (enemy.isBoss) {
          callbacks.onBossDefeated?.();
        } else {
          callbacks.onEnemyDefeated?.(enemy);
        }
      }
    }
  }

  updateEnemies(dt, player, enemies, map, bossActive, callbacks) {
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      if (enemy.attackCooldown > 0) enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);

      // 擊退處理
      if (Math.hypot(enemy.knockVx, enemy.knockVy) > 3) {
        this._moveEnemy(enemy, enemy.knockVx * dt, enemy.knockVy * dt, map);
        const damp = Math.pow(0.004, dt);
        enemy.knockVx *= damp;
        enemy.knockVy *= damp;
      }

      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (enemy.isBoss) {
        this._updateBoss(dt, enemy, player, enemies, map, dx, dy, dist, bossActive, callbacks);
      } else {
        this._updateRegularEnemy(dt, enemy, map, dx, dy, dist);
      }

      // 接觸傷害判定
      const touchDist = enemy.radius + player.radius + (enemy.isBoss ? 2 : 1);
      if (dist < touchDist && enemy.attackCooldown <= 0) {
        if (player.takeDamage(enemy.atk, enemy.x, enemy.y)) {
          enemy.attackCooldown = enemy.isBoss ? 0.85 : 0.7;
          audio.playerHurt();
          this.addShake(enemy.isBoss ? 4.2 : 2.8, 0.16);
          this.spawnFloatText(player.x, player.y - 12, `-${enemy.atk}`, '#ff6b6b', 8);
          this.spawnBurst(player.x, player.y, '#ff7373', 7, 45);
          callbacks.onPlayerHurt?.(player.hp);
        }
      }
    }
  }

  _updateRegularEnemy(dt, enemy, map, dx, dy, dist) {
    if (dist < enemy.aggro) {
      const spd = enemy.speed;
      this._moveEnemy(enemy, (dx / dist) * spd * dt, (dy / dist) * spd * dt, map);
    } else {
      enemy.wanderTimer -= dt;
      if (enemy.wanderTimer <= 0) {
        enemy.wanderTimer = 1.4 + Math.random() * 1.8;
        const homeDist = Math.hypot(enemy.homeX - enemy.x, enemy.homeY - enemy.y);
        if (homeDist > 42) {
          enemy.wanderX = (enemy.homeX - enemy.x) / homeDist;
          enemy.wanderY = (enemy.homeY - enemy.y) / homeDist;
        } else if (Math.random() < 0.45) {
          enemy.wanderX = 0;
          enemy.wanderY = 0;
        } else {
          const a = Math.random() * Math.PI * 2;
          enemy.wanderX = Math.cos(a);
          enemy.wanderY = Math.sin(a);
        }
      }
      if (enemy.wanderX !== 0 || enemy.wanderY !== 0) {
        this._moveEnemy(
          enemy,
          enemy.wanderX * enemy.speed * 0.45 * dt,
          enemy.wanderY * enemy.speed * 0.45 * dt,
          map
        );
      }
    }
  }

  _updateBoss(dt, boss, player, enemies, map, dx, dy, dist, bossActive, callbacks) {
    if (!bossActive) return;

    // 半血進入第二階段狂怒
    if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5) {
      boss.phase = 2;
      boss.speed = 36;
      boss.slamWarningMax = 0.85;
      audio.bossRoar();
      this.addShake(4.5, 0.32);
      this.spawnBurst(boss.x, boss.y, '#ff7755', 18, 70);
      this.spawnFloatText(boss.x, boss.y - 20, '狂怒覺醒！', '#ff8c66', 9);
      callbacks.onBossPhase2?.();

      // 召喚 1 隻小史萊姆助戰
      if (!boss.summoned) {
        boss.summoned = true;
        const def = ENEMY_TYPES.slime;
        enemies.push({
          id: 900 + Math.floor(Math.random() * 99),
          type: 'slime',
          name: def.name,
          x: boss.x + 26,
          y: boss.y + 10,
          homeX: boss.x,
          homeY: boss.y,
          hp: def.hp,
          maxHp: def.hp,
          atk: def.atk,
          speed: def.speed + 8,
          exp: def.exp,
          coins: def.coins,
          aggro: 160,
          radius: def.radius,
          isBoss: false,
          knockVx: 0,
          knockVy: 0,
          hitFlash: 0,
          attackCooldown: 0.8,
          wanderTimer: 1,
          wanderX: 0,
          wanderY: 0,
          alive: true,
        });
      }
    }

    // 震地光環蓄力中
    if (boss.slamWarning > 0) {
      boss.slamWarning -= dt;
      if (boss.slamWarning <= 0) {
        boss.slamWarning = 0;
        audio.bossSlam();
        this.addShake(4.8, 0.28);
        this.spawnBurst(boss.x, boss.y, boss.phase === 2 ? '#ff7c52' : '#f7d56a', 20, 88);
        const slamRange = 54;
        if (dist <= slamRange) {
          const dmg = boss.phase === 2 ? boss.atk + 3 : boss.atk;
          if (player.takeDamage(dmg, boss.x, boss.y)) {
            audio.playerHurt();
            this.spawnFloatText(player.x, player.y - 12, `-${dmg}`, '#ff5e5e', 9);
            callbacks.onPlayerHurt?.(player.hp);
          }
        }
        boss.bossTimer = boss.phase === 2 ? 2.1 : 2.9;
      }
      return;
    }

    // 衝鋒階段
    if (boss.dashTimer > 0) {
      boss.dashTimer -= dt;
      this._moveEnemy(boss, boss.dashDirX * 108 * dt, boss.dashDirY * 108 * dt, map);
      if (Math.random() < 0.5) {
        this.spawnBurst(boss.x, boss.y + 6, '#b8a98a', 1, 18);
      }
      return;
    }

    // 平常追蹤玩家
    this._moveEnemy(boss, (dx / dist) * boss.speed * dt, (dy / dist) * boss.speed * dt, map);

    boss.bossTimer -= dt;
    if (boss.bossTimer <= 0) {
      if (dist < 62 || Math.random() < 0.6) {
        boss.slamWarning = boss.slamWarningMax;
      } else {
        boss.dashDirX = dx / dist;
        boss.dashDirY = dy / dist;
        boss.dashTimer = 0.42;
        boss.bossTimer = boss.phase === 2 ? 1.9 : 2.6;
        audio.bossRoar();
      }
    }
  }

  _moveEnemy(enemy, dx, dy, map) {
    if (dx !== 0 && map.isWalkablePoint(enemy.x + dx, enemy.y, enemy.radius)) {
      enemy.x += dx;
    }
    if (dy !== 0 && map.isWalkablePoint(enemy.x, enemy.y + dy, enemy.radius)) {
      enemy.y += dy;
    }
  }

  renderEffects(ctx, camX, camY) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(
        Math.round(p.x - camX - p.size / 2),
        Math.round(p.y - camY - p.size / 2),
        p.size,
        p.size
      );
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `bold ${ft.size}px "Noto Sans TC", monospace`;
      const sx = Math.round(ft.x - camX);
      const sy = Math.round(ft.y - camY);
      ctx.fillStyle = '#0e1613';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.globalAlpha = 1;
  }
}
