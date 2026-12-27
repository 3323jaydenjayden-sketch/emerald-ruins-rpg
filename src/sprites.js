// 純 Canvas 程式化像素繪圖：地形磚塊、物件、角色、怪物與 Boss
import { TILE, TILE_SIZE, WEAPONS } from './config.js';

function hash(x, y) {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) % 1000;
}

export function drawTile(ctx, type, tx, ty, sx, sy, time) {
  const s = TILE_SIZE;
  const h = hash(tx, ty);
  const frame = Math.floor(time * 3);

  switch (type) {
    case TILE.DEEP_WATER: {
      ctx.fillStyle = '#18546b';
      ctx.fillRect(sx, sy, s, s);
      const shift = (frame + tx) % 4;
      ctx.fillStyle = '#25708a';
      ctx.fillRect(sx + ((2 + shift * 3) % 12), sy + 4, 4, 1);
      ctx.fillRect(sx + ((9 + shift * 2) % 11), sy + 11, 4, 1);
      break;
    }
    case TILE.WATER: {
      ctx.fillStyle = '#267c94';
      ctx.fillRect(sx, sy, s, s);
      const wave = (frame + tx + ty) % 3;
      ctx.fillStyle = '#48a6b8';
      ctx.fillRect(sx + 1 + wave, sy + 3, 5, 1);
      ctx.fillRect(sx + 8 - wave, sy + 9, 5, 1);
      ctx.fillStyle = '#89d4de';
      if ((frame + h) % 6 === 0) {
        ctx.fillRect(sx + 4 + (h % 7), sy + 6, 2, 1);
      }
      break;
    }
    case TILE.SAND: {
      ctx.fillStyle = '#dcc58e';
      ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#c8af76';
      if (h % 2 === 0) {
        ctx.fillRect(sx + 3, sy + 5, 2, 1);
        ctx.fillRect(sx + 10, sy + 12, 2, 1);
      } else {
        ctx.fillRect(sx + 6, sy + 3, 1, 1);
        ctx.fillRect(sx + 12, sy + 8, 2, 1);
      }
      ctx.fillStyle = '#efe0b4';
      if (h % 5 === 0) ctx.fillRect(sx + 4, sy + 11, 2, 1);
      break;
    }
    case TILE.GRASS: {
      ctx.fillStyle = h % 2 === 0 ? '#4e8e50' : '#4a884d';
      ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#60a65b';
      const gx = 2 + (h % 9);
      const gy = 3 + ((h >> 2) % 9);
      ctx.fillRect(sx + gx, sy + gy, 1, 2);
      ctx.fillRect(sx + gx + 2, sy + gy + 1, 1, 1);
      if (h % 3 === 0) {
        ctx.fillStyle = '#3b733e';
        ctx.fillRect(sx + ((gx + 6) % 13), sy + ((gy + 5) % 13), 2, 1);
      }
      break;
    }
    case TILE.FLOWER: {
      drawTile(ctx, TILE.GRASS, tx, ty, sx, sy, time);
      const sway = Math.floor(time * 2 + tx) % 2 === 0 ? 0 : 1;
      ctx.fillStyle = h % 2 === 0 ? '#f6e16b' : '#f094a2';
      ctx.fillRect(sx + 4 + sway, sy + 5, 2, 2);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(sx + 5 + sway, sy + 5, 1, 1);
      ctx.fillStyle = '#7ad1f0';
      ctx.fillRect(sx + 10, sy + 10, 2, 2);
      break;
    }
    case TILE.PATH: {
      ctx.fillStyle = '#b99c6b';
      ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#a28557';
      ctx.fillRect(sx + (h % 4), sy + 2, 3, 2);
      ctx.fillRect(sx + 9, sy + 10, 4, 2);
      ctx.fillStyle = '#ceb584';
      ctx.fillRect(sx + 5, sy + 6, 3, 1);
      break;
    }
    case TILE.FOREST: {
      // 濃密像素樹冠
      ctx.fillStyle = '#336538';
      ctx.fillRect(sx, sy, s, s);
      // 樹幹
      ctx.fillStyle = '#5c4128';
      ctx.fillRect(sx + 6, sy + 11, 4, 5);
      // 外層深綠葉
      ctx.fillStyle = '#204a2c';
      ctx.fillRect(sx + 2, sy + 3, 12, 9);
      ctx.fillRect(sx + 4, sy + 1, 8, 12);
      // 中層葉
      ctx.fillStyle = '#2f6c39';
      ctx.fillRect(sx + 2, sy + 2, 12, 8);
      ctx.fillRect(sx + 4, sy + 1, 8, 9);
      // 頂部受光葉
      ctx.fillStyle = '#4f994a';
      ctx.fillRect(sx + 4, sy + 2, 4, 3);
      ctx.fillRect(sx + 8, sy + 3, 3, 2);
      if (h % 4 === 0) {
        ctx.fillStyle = '#73be59';
        ctx.fillRect(sx + 5, sy + 2, 2, 1);
      }
      break;
    }
    case TILE.WALL: {
      // 遺跡砂岩石牆（立體頂面+正面磚紋）
      ctx.fillStyle = '#464d47';
      ctx.fillRect(sx, sy, s, s);
      // 頂面
      ctx.fillStyle = '#7f8778';
      ctx.fillRect(sx, sy, s, 9);
      ctx.fillStyle = '#9aa191';
      ctx.fillRect(sx + 1, sy + 1, 6, 3);
      ctx.fillRect(sx + 8, sy + 1, 7, 3);
      ctx.fillRect(sx + 1, sy + 5, 10, 3);
      ctx.fillRect(sx + 12, sy + 5, 3, 3);
      // 正面陰影磚
      ctx.fillStyle = '#5a6258';
      ctx.fillRect(sx, sy + 9, s, 7);
      ctx.fillStyle = '#434a43';
      ctx.fillRect(sx, sy + 9, s, 1);
      ctx.fillRect(sx + 7, sy + 10, 1, 6);
      ctx.fillRect(sx, sy + 13, s, 1);
      // 青苔點綴
      if (h % 3 === 0) {
        ctx.fillStyle = '#4c8551';
        ctx.fillRect(sx + 2, sy + 7, 4, 3);
        ctx.fillRect(sx + 3, sy + 10, 2, 2);
      }
      break;
    }
    case TILE.FLOOR: {
      ctx.fillStyle = '#8b8f7e';
      ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#777b6c';
      ctx.fillRect(sx, sy + 7, s, 1);
      ctx.fillRect(sx, sy + 15, s, 1);
      ctx.fillRect(sx + 7, sy, 1, 8);
      ctx.fillRect(sx + 15, sy + 8, 1, 8);
      ctx.fillStyle = '#9ca190';
      ctx.fillRect(sx + 1, sy + 1, 5, 1);
      ctx.fillRect(sx + 9, sy + 9, 5, 1);
      if (h % 7 === 0) {
        ctx.fillStyle = '#4d8251';
        ctx.fillRect(sx + 2, sy + 12, 2, 2);
      }
      break;
    }
    case TILE.DOOR: {
      // 上鎖古門（厚重青銅鎖孔）
      ctx.fillStyle = '#40342a';
      ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = '#94653d';
      ctx.fillRect(sx + 2, sy + 2, 5, 12);
      ctx.fillRect(sx + 9, sy + 2, 5, 12);
      // 鐵框
      ctx.fillStyle = '#383d3b';
      ctx.fillRect(sx + 1, sy + 4, 14, 2);
      ctx.fillRect(sx + 1, sy + 11, 14, 2);
      // 金色大鎖
      ctx.fillStyle = '#e7c14e';
      ctx.fillRect(sx + 5, sy + 6, 6, 6);
      ctx.fillStyle = '#f8e48e';
      ctx.fillRect(sx + 6, sy + 7, 2, 2);
      ctx.fillStyle = '#2d2112';
      ctx.fillRect(sx + 7, sy + 8, 2, 3);
      break;
    }
    case TILE.OPEN_DOOR: {
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      ctx.fillStyle = '#5f4228';
      ctx.fillRect(sx, sy, 2, s);
      ctx.fillRect(sx + s - 2, sy, 2, s);
      break;
    }
    case TILE.BRIDGE: {
      ctx.fillStyle = '#267c94';
      ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#8b6239';
      ctx.fillRect(sx, sy + 1, s, 14);
      ctx.fillStyle = '#a87a4a';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(sx + i * 4, sy + 2, 3, 12);
      }
      ctx.fillStyle = '#593b20';
      ctx.fillRect(sx, sy + 1, s, 1);
      ctx.fillRect(sx, sy + 14, s, 1);
      break;
    }
    case TILE.TORCH: {
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      // 石座火盆
      ctx.fillStyle = '#484a45';
      ctx.fillRect(sx + 4, sy + 9, 8, 5);
      ctx.fillStyle = '#6c7067';
      ctx.fillRect(sx + 3, sy + 8, 10, 2);
      // 動態火焰
      const flicker = Math.floor(time * 9 + tx * 2 + ty) % 3;
      ctx.fillStyle = '#e25a2b';
      ctx.fillRect(sx + 5, sy + 4 + (flicker === 0 ? 0 : 1), 6, 5);
      ctx.fillStyle = '#f6ab3c';
      ctx.fillRect(sx + 6, sy + 3 + flicker % 2, 4, 4);
      ctx.fillStyle = '#fff5b0';
      ctx.fillRect(sx + 7, sy + 5, 2, 2);
      break;
    }
    case TILE.SPRING: {
      // 閃爍生命聖泉
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      ctx.fillStyle = '#497378';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = '#4ad1c5';
      ctx.fillRect(sx + 2, sy + 2, 12, 12);
      const pulse = Math.floor(time * 4 + tx) % 2;
      ctx.fillStyle = pulse === 0 ? '#a8fff6' : '#73e8db';
      ctx.fillRect(sx + 4, sy + 4, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 5 + pulse, sy + 5, 2, 2);
      break;
    }
    case TILE.ALTAR: {
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      ctx.fillStyle = '#5c7566';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = '#3f8c6c';
      ctx.fillRect(sx + 3, sy + 3, 10, 10);
      ctx.fillStyle = '#f0cf65';
      ctx.fillRect(sx + 6, sy + 6, 4, 4);
      break;
    }
    case TILE.PILLAR: {
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(sx + 3, sy + 12, 11, 3);
      ctx.fillStyle = '#7c8478';
      ctx.fillRect(sx + 3, sy + 2, 10, 12);
      ctx.fillStyle = '#a9b0a1';
      ctx.fillRect(sx + 2, sy + 1, 12, 3);
      ctx.fillStyle = '#62695f';
      ctx.fillRect(sx + 5, sy + 4, 1, 9);
      ctx.fillRect(sx + 10, sy + 4, 1, 9);
      break;
    }
    default: {
      ctx.fillStyle = '#2d4435';
      ctx.fillRect(sx, sy, s, s);
    }
  }
}

export function drawChest(ctx, sx, sy, opened, time) {
  // 陰影
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(sx + 2, sy + 12, 12, 3);
  if (opened) {
    ctx.fillStyle = '#5e3d21';
    ctx.fillRect(sx + 2, sy + 5, 12, 9);
    ctx.fillStyle = '#2c1e14';
    ctx.fillRect(sx + 3, sy + 6, 10, 4);
    ctx.fillStyle = '#d3b254';
    ctx.fillRect(sx + 2, sy + 9, 12, 1);
  } else {
    ctx.fillStyle = '#8b572a';
    ctx.fillRect(sx + 2, sy + 5, 12, 9);
    ctx.fillStyle = '#b47438';
    ctx.fillRect(sx + 2, sy + 4, 12, 4);
    // 金邊與扣環
    ctx.fillStyle = '#e7c14e';
    ctx.fillRect(sx + 2, sy + 8, 12, 1);
    ctx.fillRect(sx + 7, sy + 7, 2, 4);
    // 微閃光點
    if (Math.floor(time * 4) % 4 === 0) {
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(sx + 4, sy + 4, 2, 1);
      ctx.fillRect(sx + 11, sy + 2, 1, 3);
    }
  }
}

export function drawTablet(ctx, sx, sy, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(sx + 3, sy + 13, 10, 3);
  ctx.fillStyle = '#5f6860';
  ctx.fillRect(sx + 3, sy + 3, 10, 11);
  ctx.fillStyle = '#8f988d';
  ctx.fillRect(sx + 4, sy + 2, 8, 10);
  // 發光古文
  const glow = Math.floor(time * 3) % 2 === 0 ? '#72f0c4' : '#4ab598';
  ctx.fillStyle = glow;
  ctx.fillRect(sx + 6, sy + 5, 4, 1);
  ctx.fillRect(sx + 5, sy + 7, 6, 1);
  ctx.fillRect(sx + 7, sy + 9, 2, 1);
}

export function drawNpc(ctx, sx, sy, variant, time) {
  const bob = Math.floor(time * 2.5) % 2;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(sx + 4, sy + 13, 8, 2);

  if (variant === 'elder') {
    // 守島長老（白鬍綠袍）
    ctx.fillStyle = '#2d5c46';
    ctx.fillRect(sx + 4, sy + 8 + bob, 8, 6);
    ctx.fillStyle = '#f2cda0';
    ctx.fillRect(sx + 5, sy + 3 + bob, 6, 5);
    ctx.fillStyle = '#f0eee6';
    ctx.fillRect(sx + 4, sy + 6 + bob, 8, 3);
    ctx.fillStyle = '#554434';
    ctx.fillRect(sx + 4, sy + 2 + bob, 8, 2);
    ctx.fillStyle = '#1b1d1c';
    ctx.fillRect(sx + 6, sy + 5 + bob, 1, 1);
    ctx.fillRect(sx + 9, sy + 5 + bob, 1, 1);
    // 木杖
    ctx.fillStyle = '#8a623b';
    ctx.fillRect(sx + 12, sy + 4 + bob, 1, 10);
    ctx.fillStyle = '#6ce8be';
    ctx.fillRect(sx + 12, sy + 3 + bob, 1, 1);
  } else {
    // 探險家（藍斗篷）
    ctx.fillStyle = '#36658a';
    ctx.fillRect(sx + 4, sy + 8 + bob, 8, 6);
    ctx.fillStyle = '#f2cda0';
    ctx.fillRect(sx + 5, sy + 3 + bob, 6, 5);
    ctx.fillStyle = '#9c5a2c';
    ctx.fillRect(sx + 3, sy + 2 + bob, 10, 2);
    ctx.fillStyle = '#1b1d1c';
    ctx.fillRect(sx + 6, sy + 5 + bob, 1, 1);
    ctx.fillRect(sx + 9, sy + 5 + bob, 1, 1);
  }
}

export function drawPlayer(ctx, player, camX, camY, time) {
  const px = Math.round(player.x - camX);
  const py = Math.round(player.y - camY);

  // 無敵閃爍
  if (player.invuln > 0 && Math.floor(player.invuln * 18) % 2 === 0) {
    return;
  }

  const moving = player.moving;
  const step = moving ? (Math.floor(player.animTime * 9) % 2) : 0;
  const bob = moving ? -step : 0;

  // 腳下陰影
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(px - 5, py + 5, 10, 3);

  // 腳部
  ctx.fillStyle = '#5c3c22';
  ctx.fillRect(px - 4, py + 3 + (step ? -1 : 0), 3, 3);
  ctx.fillRect(px + 1, py + 3 + (step ? 0 : -1), 3, 3);

  // 翡翠冒險外袍
  ctx.fillStyle = '#2d8c52';
  ctx.fillRect(px - 5, py - 2 + bob, 10, 6);
  ctx.fillStyle = '#40b068';
  ctx.fillRect(px - 4, py - 2 + bob, 8, 4);
  // 腰帶與金扣
  ctx.fillStyle = '#6d4423';
  ctx.fillRect(px - 5, py + 1 + bob, 10, 1);
  ctx.fillStyle = '#f0cc59';
  ctx.fillRect(px - 1, py + 1 + bob, 2, 1);

  // 頭部
  ctx.fillStyle = '#f4cfa2';
  ctx.fillRect(px - 4, py - 8 + bob, 8, 6);

  // 頭髮 / 尖帽
  ctx.fillStyle = '#267846';
  ctx.fillRect(px - 5, py - 10 + bob, 10, 4);
  ctx.fillRect(px - 3, py - 12 + bob, 6, 2);
  ctx.fillStyle = '#e8c456';
  ctx.fillRect(px - 5, py - 7 + bob, 10, 1);

  // 眼睛（依面向繪製）
  ctx.fillStyle = '#1b1d1b';
  if (player.facing === 'down') {
    ctx.fillRect(px - 2, py - 5 + bob, 1, 2);
    ctx.fillRect(px + 1, py - 5 + bob, 1, 2);
  } else if (player.facing === 'left') {
    ctx.fillRect(px - 3, py - 5 + bob, 1, 2);
  } else if (player.facing === 'right') {
    ctx.fillRect(px + 2, py - 5 + bob, 1, 2);
  }

  // 小盾牌（非揮劍側面裝飾）
  if (player.facing === 'down' || player.facing === 'right') {
    ctx.fillStyle = '#4e6c80';
    ctx.fillRect(px - 6, py - 1 + bob, 2, 4);
  } else if (player.facing === 'left') {
    ctx.fillStyle = '#4e6c80';
    ctx.fillRect(px + 4, py - 1 + bob, 2, 4);
  }

  // 揮劍弧光特效
  if (player.attackTimer > 0) {
    const weapon = WEAPONS[player.weaponIndex] || WEAPONS[0];
    const progress = 1 - player.attackTimer / player.attackDuration;
    const baseAngle =
      player.facing === 'right'
        ? 0
        : player.facing === 'down'
          ? Math.PI / 2
          : player.facing === 'left'
            ? Math.PI
            : -Math.PI / 2;
    const swingAngle = baseAngle + (progress - 0.5) * 2.1;

    ctx.save();
    ctx.translate(px, py - 1);

    // 劍弧殘影
    ctx.strokeStyle = 'rgba(255, 250, 214, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, weapon.range - 3, baseAngle - 0.95, swingAngle, false);
    ctx.stroke();

    // 劍身
    ctx.rotate(swingAngle);
    ctx.fillStyle = '#6c4926';
    ctx.fillRect(2, -1, 5, 2);
    ctx.fillStyle = weapon.color;
    ctx.fillRect(7, -1.5, weapon.range - 8, 3);
    ctx.fillStyle = weapon.tip;
    ctx.fillRect(weapon.range - 3, -1, 3, 2);
    ctx.restore();
  }
}

export function drawEnemy(ctx, enemy, camX, camY, time) {
  const ex = Math.round(enemy.x - camX);
  const ey = Math.round(enemy.y - camY);
  const hurtFlash = enemy.hitFlash > 0;
  const bob = Math.floor(time * 5 + enemy.id) % 2;

  if (enemy.type === 'boss') {
    // 震地警告圈
    if (enemy.slamWarning > 0) {
      const ratio = 1 - enemy.slamWarning / enemy.slamWarningMax;
      const r = 18 + ratio * 38;
      ctx.save();
      ctx.strokeStyle = enemy.phase === 2 ? 'rgba(255, 92, 66, 0.95)' : 'rgba(255, 200, 74, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = enemy.phase === 2 ? 'rgba(255, 82, 58, 0.16)' : 'rgba(255, 208, 74, 0.14)';
      ctx.fill();
      ctx.restore();
    }

    // Boss 大陰影
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(ex - 13, ey + 9, 26, 5);

    const bodyCol = hurtFlash ? '#ffffff' : enemy.phase === 2 ? '#7b4c49' : '#58695e';
    const stoneHi = hurtFlash ? '#ffffff' : enemy.phase === 2 ? '#b86c5c' : '#859889';
    const coreCol = hurtFlash ? '#fff2b0' : enemy.phase === 2 ? '#ff6147' : '#5af2bd';

    // 巨像軀幹
    ctx.fillStyle = bodyCol;
    ctx.fillRect(ex - 12, ey - 14 + bob, 24, 24);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(ex - 11, ey - 13 + bob, 22, 8);
    // 雙肩巨石
    ctx.fillStyle = bodyCol;
    ctx.fillRect(ex - 16, ey - 11 + bob, 6, 13);
    ctx.fillRect(ex + 10, ey - 11 + bob, 6, 13);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(ex - 15, ey - 11 + bob, 5, 4);
    ctx.fillRect(ex + 10, ey - 11 + bob, 5, 4);
    // 古代符文核心
    ctx.fillStyle = '#1f2824';
    ctx.fillRect(ex - 5, ey - 4 + bob, 10, 8);
    ctx.fillStyle = coreCol;
    ctx.fillRect(ex - 3, ey - 2 + bob, 6, 4);
    // 雙眼
    ctx.fillStyle = coreCol;
    ctx.fillRect(ex - 6, ey - 10 + bob, 4, 2);
    ctx.fillRect(ex + 2, ey - 10 + bob, 4, 2);
    // 王冠
    ctx.fillStyle = '#d9b54c';
    ctx.fillRect(ex - 8, ey - 17 + bob, 16, 3);
    ctx.fillRect(ex - 5, ey - 20 + bob, 3, 3);
    ctx.fillRect(ex + 2, ey - 20 + bob, 3, 3);
    return;
  }

  // 小陰影
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(ex - 5, ey + 4, 10, 2);

  if (enemy.type === 'slime') {
    const squash = Math.floor(time * 6 + enemy.id) % 2;
    ctx.fillStyle = hurtFlash ? '#ffffff' : '#3ac977';
    ctx.fillRect(ex - 5 - squash, ey - 3 + squash, 10 + squash * 2, 7 - squash);
    ctx.fillRect(ex - 4, ey - 5 + squash, 8, 3);
    ctx.fillStyle = hurtFlash ? '#fff' : '#8ef7b4';
    ctx.fillRect(ex - 3, ey - 4 + squash, 3, 2);
    ctx.fillStyle = '#173623';
    ctx.fillRect(ex - 2, ey - 1 + squash, 1, 2);
    ctx.fillRect(ex + 1, ey - 1 + squash, 1, 2);
  } else if (enemy.type === 'bat') {
    const flap = Math.floor(time * 14 + enemy.id) % 2;
    ctx.fillStyle = hurtFlash ? '#ffffff' : '#58446b';
    ctx.fillRect(ex - 3, ey - 4, 6, 5);
    // 翅膀
    ctx.fillRect(ex - 7, ey - (flap ? 5 : 2), 4, 3);
    ctx.fillRect(ex + 3, ey - (flap ? 5 : 2), 4, 3);
    ctx.fillStyle = '#ff6d6d';
    ctx.fillRect(ex - 2, ey - 2, 1, 1);
    ctx.fillRect(ex + 1, ey - 2, 1, 1);
  } else if (enemy.type === 'skeleton') {
    ctx.fillStyle = hurtFlash ? '#ffffff' : '#e4e0d0';
    // 頭骨
    ctx.fillRect(ex - 4, ey - 8 + bob, 8, 6);
    ctx.fillStyle = '#252120';
    ctx.fillRect(ex - 2, ey - 6 + bob, 2, 2);
    ctx.fillRect(ex + 1, ey - 6 + bob, 2, 2);
    // 胸骨與武器
    ctx.fillStyle = hurtFlash ? '#ffffff' : '#cbc5b2';
    ctx.fillRect(ex - 3, ey - 2 + bob, 6, 6);
    ctx.fillStyle = '#8b9ba6';
    ctx.fillRect(ex + 4, ey - 5 + bob, 2, 8);
  } else if (enemy.type === 'golem') {
    ctx.fillStyle = hurtFlash ? '#ffffff' : '#657069';
    ctx.fillRect(ex - 6, ey - 8 + bob, 12, 12);
    ctx.fillStyle = hurtFlash ? '#ffffff' : '#96a199';
    ctx.fillRect(ex - 5, ey - 7 + bob, 10, 4);
    ctx.fillStyle = '#6af5c4';
    ctx.fillRect(ex - 3, ey - 4 + bob, 2, 2);
    ctx.fillRect(ex + 1, ey - 4 + bob, 2, 2);
    ctx.fillStyle = '#434a45';
    ctx.fillRect(ex - 8, ey - 5 + bob, 2, 7);
    ctx.fillRect(ex + 6, ey - 5 + bob, 2, 7);
  }

  // 受傷時顯示極簡小血條
  if (enemy.hp < enemy.maxHp) {
    const bw = 12;
    const bx = ex - bw / 2;
    const by = ey - 12;
    ctx.fillStyle = '#181a18';
    ctx.fillRect(bx, by, bw, 3);
    ctx.fillStyle = '#eb5454';
    ctx.fillRect(bx + 1, by + 1, Math.max(1, Math.round((bw - 2) * (enemy.hp / enemy.maxHp))), 1);
  }
}
