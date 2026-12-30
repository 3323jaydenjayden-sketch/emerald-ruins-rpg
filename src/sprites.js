// 高精細 32×32 像素程式化繪圖（在 2× 解析度畫布上以 0.5 邏輯縮放繪製，細緻度提升 4 倍）
import { TILE, WEAPONS } from './config.js';

function hash(x, y) {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) % 1000;
}

// 將 32×32 像素座標映射到邏輯 16×16 格子
function beginHiRes(ctx, ox, oy) {
  ctx.save();
  ctx.translate(Math.round(ox), Math.round(oy));
  ctx.scale(0.5, 0.5);
}

// 繪製各階武器的細緻像素劍身（劍柄朝 -x、劍尖朝 +x，原點在握柄）
function drawWeaponBlade(ctx, weapon, len = 26) {
  const hilt = weapon.hilt || '#5a3c22';
  const guard = weapon.guard || '#d4b25b';
  const blade = weapon.color || '#cbd5db';
  const edge = weapon.edge || '#ffffff';
  const bw = weapon.width || 3.5;

  // 握柄與尾飾球
  ctx.fillStyle = guard;
  ctx.fillRect(-3, -2, 3, 4);
  ctx.fillStyle = hilt;
  ctx.fillRect(0, -1.5, 6, 3);
  ctx.fillStyle = '#1b1e1c';
  ctx.fillRect(2, -1.5, 1, 3);
  ctx.fillRect(4, -1.5, 1, 3);

  // 護手造型（依階級強化）
  ctx.fillStyle = guard;
  if (weapon.style === 'holy' || weapon.style === 'dragon') {
    // 翼狀 / 龍牙護手
    ctx.fillRect(6, -6, 3, 12);
    ctx.fillRect(8, -8, 2, 3);
    ctx.fillRect(8, 5, 2, 3);
    ctx.fillStyle = weapon.style === 'dragon' ? '#58ffd0' : '#fff8c4';
    ctx.fillRect(7, -1.5, 2, 3);
  } else if (weapon.style === 'flame') {
    ctx.fillRect(6, -5, 3, 10);
    ctx.fillStyle = '#ff6a33';
    ctx.fillRect(6, -2, 2, 4);
  } else if (weapon.style === 'broad') {
    ctx.fillRect(6, -5, 3, 10);
    ctx.fillStyle = '#4cb3f0';
    ctx.fillRect(7, -1.5, 1.5, 3);
  } else {
    ctx.fillRect(6, -4, 2.5, 8);
  }

  // 劍身主體
  const bladeStart = 8.5;
  const bladeLen = Math.max(10, len - bladeStart);
  ctx.fillStyle = blade;
  ctx.fillRect(bladeStart, -bw / 2, bladeLen - 4, bw);

  // 劍鋒高光刃口
  ctx.fillStyle = edge;
  ctx.fillRect(bladeStart, -bw / 2, bladeLen - 3, Math.max(1, bw * 0.42));

  // 中脊血槽 / 符文紋
  if (weapon.style === 'holy') {
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(bladeStart + 2, -0.7, bladeLen - 7, 1.4);
  } else if (weapon.style === 'dragon') {
    ctx.fillStyle = '#e8fff7';
    ctx.fillRect(bladeStart + 2, -0.8, bladeLen - 7, 1.6);
    ctx.fillStyle = '#17664b';
    ctx.fillRect(bladeStart + 4, 0.8, 3, 1);
    ctx.fillRect(bladeStart + 10, 0.8, 3, 1);
  } else if (weapon.style === 'flame') {
    // 火焰鋸齒背刃
    ctx.fillStyle = '#ffae3b';
    ctx.fillRect(bladeStart + 3, -bw / 2 - 1.2, 4, 1.5);
    ctx.fillRect(bladeStart + 9, -bw / 2 - 1.4, 5, 1.6);
    ctx.fillStyle = '#fff0a0';
    ctx.fillRect(bladeStart + 6, -0.5, bladeLen - 9, 1);
  } else if (weapon.style === 'broad' || weapon.style === 'iron') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(bladeStart + 2, -0.5, bladeLen - 8, 1);
  } else {
    // 木劍木紋
    ctx.fillStyle = '#8f6232';
    ctx.fillRect(bladeStart + 3, 0.5, 5, 1);
    ctx.fillRect(bladeStart + 10, -0.5, 4, 1);
  }

  // 銳利劍尖
  ctx.fillStyle = blade;
  ctx.fillRect(bladeStart + bladeLen - 4, -bw * 0.35, 2.5, bw * 0.7);
  ctx.fillStyle = edge;
  ctx.fillRect(bladeStart + bladeLen - 2, -bw * 0.2, 2.5, bw * 0.4);
  ctx.fillRect(bladeStart + bladeLen, -0.6, 1.8, 1.2);
}

// 繪製微型武器圖示（供 HUD 使用，返回 data URL 或直接繪製到 canvas）
export function drawWeaponIcon(canvas, weapon) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.22, h * 0.78);
  ctx.rotate(-Math.PI / 4);
  ctx.scale(0.88, 0.88);
  drawWeaponBlade(ctx, weapon, 24);
  ctx.restore();
}

export function drawTile(ctx, type, tx, ty, sx, sy, time) {
  const h = hash(tx, ty);
  const frame = Math.floor(time * 3);
  beginHiRes(ctx, sx, sy);

  switch (type) {
    case TILE.DEEP_WATER: {
      ctx.fillStyle = '#12465c';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#185973';
      const sh = (frame + tx) % 6;
      ctx.fillRect((2 + sh * 4) % 24, 6, 9, 2);
      ctx.fillRect((15 + sh * 3) % 22, 18, 10, 2);
      ctx.fillStyle = '#287691';
      ctx.fillRect((6 + sh * 2) % 24, 12, 5, 1);
      ctx.fillRect((19 + sh) % 26, 26, 5, 1);
      break;
    }
    case TILE.WATER: {
      ctx.fillStyle = '#20728b';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#2d89a3';
      ctx.fillRect(0, (h % 8), 32, 6);
      const wave = (frame + tx + ty) % 4;
      ctx.fillStyle = '#53b2c4';
      ctx.fillRect(2 + wave * 2, 5, 10, 2);
      ctx.fillRect(16 - wave * 2, 17, 11, 2);
      ctx.fillStyle = '#8ee0eb';
      ctx.fillRect(4 + wave * 2, 5, 4, 1);
      if ((frame + h) % 5 === 0) {
        ctx.fillStyle = '#d4faff';
        ctx.fillRect(8 + (h % 14), 12, 3, 2);
        ctx.fillRect(20 - (h % 10), 25, 2, 2);
      }
      break;
    }
    case TILE.SAND: {
      ctx.fillStyle = h % 2 === 0 ? '#dfc890' : '#d8c088';
      ctx.fillRect(0, 0, 32, 32);
      // 柔和沙紋
      ctx.fillStyle = '#cab177';
      ctx.fillRect(3, 8, 8, 1);
      ctx.fillRect(18, 20, 9, 1);
      ctx.fillRect(6 + (h % 12), 25, 3, 2);
      ctx.fillRect(22 - (h % 8), 6, 2, 2);
      // 亮沙粒
      ctx.fillStyle = '#f2e4b8';
      ctx.fillRect(4, 12, 2, 1);
      ctx.fillRect(14, 16, 3, 1);
      ctx.fillRect(25, 23, 2, 1);
      // 小貝殼 / 小石子
      if (h % 9 === 0) {
        ctx.fillStyle = '#f7efe1';
        ctx.fillRect(10, 10, 4, 3);
        ctx.fillStyle = '#d9b5b2';
        ctx.fillRect(11, 11, 2, 1);
      }
      break;
    }
    case TILE.GRASS: {
      ctx.fillStyle = h % 2 === 0 ? '#4d9150' : '#488a4b';
      ctx.fillRect(0, 0, 32, 32);
      // 細緻草葉簇與陰影
      const gx = 3 + (h % 14);
      const gy = 4 + ((h >> 2) % 14);
      ctx.fillStyle = '#38703b';
      ctx.fillRect(gx, gy + 3, 5, 1);
      ctx.fillRect((gx + 14) % 24, (gy + 11) % 24, 4, 2);
      ctx.fillStyle = '#62ae5c';
      ctx.fillRect(gx, gy, 2, 3);
      ctx.fillRect(gx + 3, gy + 1, 2, 2);
      ctx.fillRect((gx + 12) % 26, (gy + 15) % 26, 2, 3);
      if (h % 3 === 0) {
        ctx.fillStyle = '#7ac766';
        ctx.fillRect(gx + 1, gy, 1, 2);
        ctx.fillRect(22, 9, 2, 2);
      }
      break;
    }
    case TILE.FLOWER: {
      ctx.restore();
      drawTile(ctx, TILE.GRASS, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      const sway = Math.floor(time * 2.2 + tx) % 2 === 0 ? 0 : 1;
      const petal = h % 3 === 0 ? '#f7e165' : h % 3 === 1 ? '#f29cb0' : '#8edbff';
      // 莖葉
      ctx.fillStyle = '#2d6334';
      ctx.fillRect(9, 13, 2, 5);
      ctx.fillRect(21, 22, 2, 5);
      // 花瓣
      ctx.fillStyle = petal;
      ctx.fillRect(7 + sway, 9, 6, 4);
      ctx.fillRect(9 + sway, 7, 2, 8);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(9 + sway, 10, 2, 2);
      // 第二朵小花
      ctx.fillStyle = '#ffe57a';
      ctx.fillRect(19 - sway, 19, 5, 3);
      ctx.fillRect(21 - sway, 18, 1, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(21 - sway, 20, 1, 1);
      break;
    }
    case TILE.MUSHROOM: {
      ctx.restore();
      drawTile(ctx, TILE.GRASS, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      const pulse = Math.floor(time * 2.5 + tx) % 2 === 0 ? '#7df2ff' : '#a8f9ff';
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(8, 22, 8, 3);
      ctx.fillRect(18, 15, 6, 2);
      // 菇柄
      ctx.fillStyle = '#dfd9c7';
      ctx.fillRect(10, 16, 4, 7);
      ctx.fillRect(20, 11, 3, 5);
      // 發光菇傘
      ctx.fillStyle = '#2a9cb5';
      ctx.fillRect(6, 12, 12, 5);
      ctx.fillRect(8, 9, 8, 4);
      ctx.fillStyle = pulse;
      ctx.fillRect(9, 10, 2, 2);
      ctx.fillRect(14, 13, 2, 2);
      ctx.fillStyle = '#d4749c';
      ctx.fillRect(17, 8, 8, 4);
      ctx.fillStyle = '#ffd6e6';
      ctx.fillRect(19, 9, 2, 1);
      break;
    }
    case TILE.PATH: {
      ctx.fillStyle = '#b99a67';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#a48554';
      ctx.fillRect(2, 3, 9, 4);
      ctx.fillRect(16, 14, 11, 5);
      ctx.fillRect(4, 22, 8, 4);
      ctx.fillStyle = '#d2b786';
      ctx.fillRect(5, 8, 7, 3);
      ctx.fillRect(19, 4, 6, 3);
      ctx.fillRect(13, 23, 8, 3);
      // 邊緣碎石
      ctx.fillStyle = '#8b7148';
      ctx.fillRect(11, 12, 2, 2);
      ctx.fillRect(26, 26, 3, 2);
      break;
    }
    case TILE.FOREST: {
      // 深綠地底
      ctx.fillStyle = '#28522e';
      ctx.fillRect(0, 0, 32, 32);
      // 陰影
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(6, 26, 20, 5);
      // 樹幹與樹皮
      ctx.fillStyle = '#4f3520';
      ctx.fillRect(12, 21, 8, 9);
      ctx.fillStyle = '#6e4b2e';
      ctx.fillRect(13, 21, 3, 8);
      // 外層深樹冠
      ctx.fillStyle = '#183b22';
      ctx.fillRect(3, 8, 26, 15);
      ctx.fillRect(6, 3, 20, 22);
      ctx.fillRect(10, 1, 12, 6);
      // 中層濃葉
      ctx.fillStyle = '#265c32';
      ctx.fillRect(4, 7, 24, 13);
      ctx.fillRect(7, 3, 18, 17);
      // 層次葉簇
      ctx.fillStyle = '#387f40';
      ctx.fillRect(6, 5, 11, 8);
      ctx.fillRect(16, 7, 10, 8);
      ctx.fillRect(10, 13, 12, 6);
      // 頂部受光嫩葉
      ctx.fillStyle = '#55ad4f';
      ctx.fillRect(8, 5, 6, 4);
      ctx.fillRect(17, 7, 5, 3);
      ctx.fillStyle = '#7ad162';
      ctx.fillRect(9, 5, 3, 2);
      if (h % 4 === 0) {
        ctx.fillStyle = '#d95367'; // 樹果點綴
        ctx.fillRect(12, 13, 2, 2);
        ctx.fillRect(21, 11, 2, 2);
      }
      break;
    }
    case TILE.WALL: {
      // 立體遺跡砂岩石牆
      ctx.fillStyle = '#3c433e';
      ctx.fillRect(0, 0, 32, 32);
      // 頂面
      ctx.fillStyle = '#7c8576';
      ctx.fillRect(0, 0, 32, 17);
      ctx.fillStyle = '#9aa393';
      ctx.fillRect(1, 1, 14, 7);
      ctx.fillRect(16, 1, 15, 7);
      ctx.fillRect(1, 9, 20, 7);
      ctx.fillRect(22, 9, 9, 7);
      ctx.fillStyle = '#b4bca9';
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillRect(16, 1, 15, 2);
      // 正面立體石磚
      ctx.fillStyle = '#576056';
      ctx.fillRect(0, 17, 32, 15);
      ctx.fillStyle = '#39403a';
      ctx.fillRect(0, 17, 32, 2);
      ctx.fillRect(14, 19, 2, 13);
      ctx.fillRect(0, 25, 32, 2);
      ctx.fillRect(6, 27, 2, 5);
      ctx.fillRect(24, 27, 2, 5);
      // 青苔與藤蔓
      if (h % 3 === 0) {
        ctx.fillStyle = '#47824e';
        ctx.fillRect(3, 13, 7, 6);
        ctx.fillRect(5, 19, 4, 4);
        ctx.fillStyle = '#67ab65';
        ctx.fillRect(4, 13, 4, 2);
      }
      break;
    }
    case TILE.DARK_WALL: {
      ctx.fillStyle = '#1f1d2e';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#3c3b52';
      ctx.fillRect(0, 0, 32, 17);
      ctx.fillStyle = '#4f4e6b';
      ctx.fillRect(2, 2, 13, 6);
      ctx.fillRect(17, 2, 13, 6);
      ctx.fillRect(1, 10, 19, 6);
      ctx.fillStyle = '#2d2c40';
      ctx.fillRect(0, 17, 32, 15);
      ctx.fillStyle = '#201f30';
      ctx.fillRect(0, 17, 32, 2);
      ctx.fillRect(15, 19, 2, 13);
      ctx.fillRect(0, 25, 32, 2);
      if (h % 4 === 0) {
        ctx.fillStyle = '#53c8e8';
        ctx.fillRect(22, 12, 3, 2);
        ctx.fillRect(6, 22, 2, 2);
      }
      break;
    }
    case TILE.FLOOR: {
      ctx.fillStyle = '#8b9080';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#73786a';
      ctx.fillRect(0, 15, 32, 1);
      ctx.fillRect(0, 31, 32, 1);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(31, 16, 1, 16);
      ctx.fillStyle = '#9fa594';
      ctx.fillRect(1, 1, 13, 2);
      ctx.fillRect(17, 17, 13, 2);
      ctx.fillStyle = '#949a89';
      ctx.fillRect(2, 3, 11, 10);
      ctx.fillRect(18, 19, 11, 10);
      if (h % 6 === 0) {
        ctx.fillStyle = '#4f8554';
        ctx.fillRect(3, 26, 4, 4);
      }
      if (h % 8 === 0) {
        ctx.fillStyle = '#606458'; // 細裂紋
        ctx.fillRect(19, 5, 4, 1);
        ctx.fillRect(22, 6, 1, 3);
      }
      break;
    }
    case TILE.DARK_FLOOR: {
      ctx.fillStyle = '#3b3c4d';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#2e2f3d';
      ctx.fillRect(0, 15, 32, 1);
      ctx.fillRect(0, 31, 32, 1);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(31, 16, 1, 16);
      ctx.fillStyle = '#48495c';
      ctx.fillRect(2, 2, 12, 11);
      ctx.fillRect(18, 18, 12, 11);
      if (h % 7 === 0) {
        ctx.fillStyle = '#5f6780';
        ctx.fillRect(6, 7, 3, 2);
        ctx.fillRect(24, 23, 3, 2);
      }
      break;
    }
    case TILE.WOOD_DECK: {
      ctx.fillStyle = '#734f2d';
      ctx.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 4; i++) {
        const y = i * 8;
        ctx.fillStyle = i % 2 === 0 ? '#96683d' : '#8a5f36';
        ctx.fillRect(0, y + 1, 32, 6);
        ctx.fillStyle = '#ad7c4d';
        ctx.fillRect(1, y + 1, 30, 2);
        ctx.fillStyle = '#4f351d';
        ctx.fillRect(0, y, 32, 1);
        // 鐵釘
        ctx.fillStyle = '#332e2b';
        ctx.fillRect(3, y + 3, 2, 2);
        ctx.fillRect(27, y + 3, 2, 2);
      }
      break;
    }
    case TILE.CRYSTAL: {
      ctx.restore();
      drawTile(ctx, TILE.DARK_FLOOR, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      const glow = Math.floor(time * 4 + tx) % 2 === 0 ? '#92f8ff' : '#56d6f5';
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(5, 25, 22, 5);
      // 左晶柱
      ctx.fillStyle = '#2d7fb3';
      ctx.fillRect(6, 13, 6, 14);
      ctx.fillStyle = '#55b8e8';
      ctx.fillRect(7, 10, 4, 15);
      // 右晶柱
      ctx.fillStyle = '#3b6cb5';
      ctx.fillRect(19, 15, 7, 12);
      ctx.fillStyle = '#6bd3ff';
      ctx.fillRect(20, 12, 4, 13);
      // 主水晶
      ctx.fillStyle = '#2694cc';
      ctx.fillRect(11, 5, 10, 22);
      ctx.fillStyle = glow;
      ctx.fillRect(13, 2, 6, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, 4, 2, 9);
      break;
    }
    case TILE.DOOR: {
      ctx.fillStyle = '#362a20';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#734c2b';
      ctx.fillRect(2, 2, 28, 28);
      ctx.fillStyle = '#91633b';
      ctx.fillRect(4, 4, 11, 24);
      ctx.fillRect(17, 4, 11, 24);
      // 鐵條與鉚釘
      ctx.fillStyle = '#363c3a';
      ctx.fillRect(2, 8, 28, 3);
      ctx.fillRect(2, 22, 28, 3);
      ctx.fillStyle = '#7b8783';
      ctx.fillRect(5, 9, 2, 1);
      ctx.fillRect(25, 9, 2, 1);
      // 金色封印大鎖
      ctx.fillStyle = '#876321';
      ctx.fillRect(10, 11, 12, 12);
      ctx.fillStyle = '#e7c14e';
      ctx.fillRect(11, 12, 10, 10);
      ctx.fillStyle = '#fff0a3';
      ctx.fillRect(12, 13, 4, 3);
      ctx.fillStyle = '#291e12';
      ctx.fillRect(15, 15, 2, 5);
      break;
    }
    case TILE.OPEN_DOOR: {
      ctx.restore();
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      ctx.fillStyle = '#5c4026';
      ctx.fillRect(0, 0, 4, 32);
      ctx.fillRect(28, 0, 4, 32);
      ctx.fillStyle = '#87613d';
      ctx.fillRect(1, 2, 2, 28);
      ctx.fillRect(29, 2, 2, 28);
      break;
    }
    case TILE.BRIDGE: {
      ctx.fillStyle = '#20728b';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#573a20';
      ctx.fillRect(0, 2, 32, 28);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#a17344' : '#94673b';
        ctx.fillRect(i * 8 + 1, 4, 6, 24);
        ctx.fillStyle = '#ba8a58';
        ctx.fillRect(i * 8 + 2, 5, 2, 22);
      }
      // 扶手木欄
      ctx.fillStyle = '#6d4724';
      ctx.fillRect(0, 1, 32, 3);
      ctx.fillRect(0, 28, 32, 3);
      break;
    }
    case TILE.TORCH: {
      ctx.restore();
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(7, 25, 18, 5);
      // 雕紋火盆
      ctx.fillStyle = '#474c47';
      ctx.fillRect(8, 17, 16, 11);
      ctx.fillStyle = '#6c736b';
      ctx.fillRect(6, 15, 20, 4);
      ctx.fillStyle = '#d1a854';
      ctx.fillRect(9, 20, 14, 2);
      // 火焰動畫
      const f = Math.floor(time * 10 + tx * 2 + ty) % 3;
      ctx.fillStyle = '#e05024';
      ctx.fillRect(9, 6 + f, 14, 10 - f * 0.5);
      ctx.fillRect(11, 3 + (2 - f), 10, 6);
      ctx.fillStyle = '#f8b13c';
      ctx.fillRect(11, 7 + f % 2, 10, 8);
      ctx.fillStyle = '#fff6b8';
      ctx.fillRect(13, 10, 6, 5);
      break;
    }
    case TILE.SPRING: {
      ctx.restore();
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      ctx.fillStyle = '#536e70';
      ctx.fillRect(2, 2, 28, 28);
      ctx.fillStyle = '#759a9c';
      ctx.fillRect(3, 3, 26, 26);
      ctx.fillStyle = '#29b3aa';
      ctx.fillRect(5, 5, 22, 22);
      const pulse = Math.floor(time * 4 + tx) % 2;
      ctx.fillStyle = pulse === 0 ? '#78f5e9' : '#58ded1';
      ctx.fillRect(7, 7, 18, 18);
      ctx.fillStyle = '#d4fffb';
      ctx.fillRect(9 + pulse * 2, 9, 6, 4);
      ctx.fillRect(18 - pulse * 2, 19, 5, 3);
      break;
    }
    case TILE.ALTAR: {
      ctx.restore();
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      ctx.fillStyle = '#4c6657';
      ctx.fillRect(2, 2, 28, 28);
      ctx.fillStyle = '#2f7a5c';
      ctx.fillRect(5, 5, 22, 22);
      ctx.fillStyle = '#53d19a';
      ctx.fillRect(8, 8, 16, 16);
      ctx.fillStyle = '#2f7a5c';
      ctx.fillRect(10, 10, 12, 12);
      ctx.fillStyle = '#f2d061';
      ctx.fillRect(12, 12, 8, 8);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(14, 14, 4, 4);
      break;
    }
    case TILE.PILLAR: {
      ctx.restore();
      drawTile(ctx, TILE.FLOOR, tx, ty, sx, sy, time);
      beginHiRes(ctx, sx, sy);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(6, 24, 22, 6);
      ctx.fillStyle = '#6f786c';
      ctx.fillRect(6, 5, 20, 22);
      ctx.fillStyle = '#9aa395';
      ctx.fillRect(4, 2, 24, 6);
      ctx.fillRect(5, 24, 22, 4);
      ctx.fillStyle = '#b4bdaf';
      ctx.fillRect(5, 2, 22, 2);
      ctx.fillStyle = '#586055';
      ctx.fillRect(10, 8, 2, 16);
      ctx.fillRect(15, 8, 2, 16);
      ctx.fillRect(20, 8, 2, 16);
      break;
    }
    default: {
      ctx.fillStyle = '#2d4435';
      ctx.fillRect(0, 0, 32, 32);
    }
  }

  ctx.restore();
}

export function drawChest(ctx, sx, sy, opened, time) {
  beginHiRes(ctx, sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fillRect(4, 24, 24, 6);
  if (opened) {
    ctx.fillStyle = '#52341b';
    ctx.fillRect(4, 11, 24, 16);
    ctx.fillStyle = '#241810';
    ctx.fillRect(6, 12, 20, 8);
    ctx.fillStyle = '#d3b254';
    ctx.fillRect(4, 19, 24, 2);
    ctx.fillRect(14, 17, 4, 5);
  } else {
    ctx.fillStyle = '#6e421e';
    ctx.fillRect(4, 10, 24, 17);
    ctx.fillStyle = '#9c602c';
    ctx.fillRect(4, 7, 24, 10);
    ctx.fillStyle = '#bf7d40';
    ctx.fillRect(6, 7, 20, 4);
    // 金屬包邊與寶石扣
    ctx.fillStyle = '#e7c14e';
    ctx.fillRect(4, 16, 24, 2);
    ctx.fillRect(4, 7, 3, 20);
    ctx.fillRect(25, 7, 3, 20);
    ctx.fillRect(13, 13, 6, 8);
    ctx.fillStyle = '#fff3ad';
    ctx.fillRect(14, 14, 3, 2);
    ctx.fillStyle = '#38c982';
    ctx.fillRect(15, 17, 2, 2);
    // 微閃星芒
    if (Math.floor(time * 4) % 4 === 0) {
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(8, 3, 2, 6);
      ctx.fillRect(6, 5, 6, 2);
    }
  }
  ctx.restore();
}

export function drawTablet(ctx, sx, sy, time) {
  beginHiRes(ctx, sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(6, 26, 20, 5);
  ctx.fillStyle = '#4e5750';
  ctx.fillRect(6, 6, 20, 22);
  ctx.fillStyle = '#7e887d';
  ctx.fillRect(7, 4, 18, 22);
  ctx.fillStyle = '#9ea89c';
  ctx.fillRect(8, 4, 16, 4);
  const glow = Math.floor(time * 3) % 2 === 0 ? '#7df7cc' : '#4cc29e';
  ctx.fillStyle = glow;
  ctx.fillRect(11, 10, 10, 2);
  ctx.fillRect(10, 14, 12, 2);
  ctx.fillRect(12, 18, 8, 2);
  ctx.fillRect(14, 21, 4, 2);
  ctx.restore();
}

export function drawNpc(ctx, sx, sy, variant, time) {
  beginHiRes(ctx, sx, sy);
  const bob = Math.floor(time * 2.4) % 2 === 0 ? 0 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(8, 26, 16, 4);

  if (variant === 'elder') {
    // 守島長老
    ctx.fillStyle = '#1f4534';
    ctx.fillRect(8, 16 + bob, 16, 12);
    ctx.fillStyle = '#2f6e52';
    ctx.fillRect(9, 16 + bob, 14, 9);
    ctx.fillStyle = '#f0cc59';
    ctx.fillRect(15, 16 + bob, 2, 11);
    ctx.fillStyle = '#f5d2a6';
    ctx.fillRect(10, 6 + bob, 12, 10);
    ctx.fillStyle = '#f2f0e8';
    ctx.fillRect(8, 12 + bob, 16, 6);
    ctx.fillRect(10, 18 + bob, 12, 3);
    ctx.fillStyle = '#634f3c';
    ctx.fillRect(8, 3 + bob, 16, 4);
    ctx.fillStyle = '#1b1d1c';
    ctx.fillRect(12, 9 + bob, 2, 3);
    ctx.fillRect(18, 9 + bob, 2, 3);
    // 翡翠法杖
    ctx.fillStyle = '#8a623b';
    ctx.fillRect(24, 7 + bob, 2, 21);
    ctx.fillStyle = '#6cf5c8';
    ctx.fillRect(23, 4 + bob, 4, 4);
  } else {
    // 藍斗篷探險家
    ctx.fillStyle = '#294f6e';
    ctx.fillRect(8, 16 + bob, 16, 12);
    ctx.fillStyle = '#3d749e';
    ctx.fillRect(9, 16 + bob, 14, 8);
    ctx.fillStyle = '#f5d2a6';
    ctx.fillRect(10, 6 + bob, 12, 10);
    ctx.fillStyle = '#9e5c2c';
    ctx.fillRect(6, 3 + bob, 20, 4);
    ctx.fillRect(9, 1 + bob, 14, 3);
    ctx.fillStyle = '#e0c05a';
    ctx.fillRect(9, 5 + bob, 14, 2);
    ctx.fillStyle = '#1b1d1c';
    ctx.fillRect(12, 10 + bob, 2, 3);
    ctx.fillRect(18, 10 + bob, 2, 3);
  }
  ctx.restore();
}

export function drawPlayer(ctx, player, camX, camY, time) {
  if (player.invuln > 0 && Math.floor(player.invuln * 18) % 2 === 0) return;

  const px = Math.round(player.x - camX);
  const py = Math.round(player.y - camY);
  const weapon = WEAPONS[player.weaponIndex] || WEAPONS[0];
  const moving = player.moving;
  const step = moving ? (Math.floor(player.animTime * 9) % 2) : 0;
  const bob = moving ? -step * 1.5 : Math.sin(time * 3) > 0.65 ? -0.5 : 0;

  beginHiRes(ctx, px, py);

  // 腳下陰影
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fillRect(-10, 10, 20, 6);

  // 平常攜帶的武器（背在背後或持於身側，讓升級外觀立即可見！）
  if (player.attackTimer <= 0) {
    ctx.save();
    if (player.facing === 'up') {
      ctx.translate(-8, 1 + bob);
      ctx.rotate(-Math.PI * 0.62);
    } else if (player.facing === 'down') {
      ctx.translate(9, 2 + bob);
      ctx.rotate(Math.PI * 0.34);
    } else if (player.facing === 'left') {
      ctx.translate(-7, 2 + bob);
      ctx.rotate(Math.PI * 0.78);
    } else {
      ctx.translate(7, 2 + bob);
      ctx.rotate(Math.PI * 0.22);
    }
    drawWeaponBlade(ctx, weapon, Math.min(26, weapon.range * 0.92));
    ctx.restore();
  }

  // 披風下擺（移動微擺）
  ctx.fillStyle = '#1f613b';
  ctx.fillRect(-9 + (step ? 1 : -1), -2 + bob, 18, 11);

  // 雙靴
  ctx.fillStyle = '#4f321b';
  ctx.fillRect(-8, 6 + (step ? -2 : 0), 6, 5);
  ctx.fillRect(2, 6 + (step ? 0 : -2), 6, 5);
  ctx.fillStyle = '#7d5432';
  ctx.fillRect(-7, 6 + (step ? -2 : 0), 4, 2);
  ctx.fillRect(3, 6 + (step ? 0 : -2), 4, 2);

  // 翡翠冒險外袍
  ctx.fillStyle = '#257d48';
  ctx.fillRect(-9, -4 + bob, 18, 11);
  ctx.fillStyle = '#3cb066';
  ctx.fillRect(-7, -4 + bob, 14, 8);
  // 領巾 / 披風扣
  ctx.fillStyle = '#e04f58';
  ctx.fillRect(-6, -4 + bob, 12, 2);
  // 腰帶與金扣
  ctx.fillStyle = '#5c381c';
  ctx.fillRect(-9, 2 + bob, 18, 2);
  ctx.fillStyle = '#f2cf5c';
  ctx.fillRect(-2, 2 + bob, 4, 2);

  // 頭部
  ctx.fillStyle = '#f4d0a3';
  ctx.fillRect(-8, -16 + bob, 16, 12);
  ctx.fillStyle = '#e0b384';
  ctx.fillRect(-8, -6 + bob, 16, 2);

  // 鬢角頭髮
  ctx.fillStyle = '#634125';
  ctx.fillRect(-9, -12 + bob, 2, 5);
  ctx.fillRect(7, -12 + bob, 2, 5);

  // 尖頂冒險帽與金邊
  ctx.fillStyle = '#1f6e3f';
  ctx.fillRect(-10, -20 + bob, 20, 7);
  ctx.fillRect(-7, -23 + bob, 14, 4);
  ctx.fillRect(-4, -25 + bob, 8, 2);
  ctx.fillStyle = '#349959';
  ctx.fillRect(-8, -20 + bob, 12, 4);
  // 金色帽徽邊飾與羽毛
  ctx.fillStyle = '#f0cc59';
  ctx.fillRect(-10, -14 + bob, 20, 2);
  ctx.fillStyle = '#fff5cc';
  ctx.fillRect(5, -24 + bob, 5, 3);
  ctx.fillStyle = '#e0535b';
  ctx.fillRect(7, -22 + bob, 3, 2);

  // 雙眼（高對比）
  ctx.fillStyle = '#161816';
  if (player.facing === 'down') {
    ctx.fillRect(-5, -10 + bob, 2, 4);
    ctx.fillRect(3, -10 + bob, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -10 + bob, 1, 1);
    ctx.fillRect(3, -10 + bob, 1, 1);
  } else if (player.facing === 'left') {
    ctx.fillRect(-6, -10 + bob, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -10 + bob, 1, 1);
  } else if (player.facing === 'right') {
    ctx.fillRect(4, -10 + bob, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -10 + bob, 1, 1);
  }

  // 徽章圓盾
  if (player.facing === 'down' || player.facing === 'right') {
    ctx.fillStyle = '#2d4454';
    ctx.fillRect(-12, -2 + bob, 5, 9);
    ctx.fillStyle = '#6290ab';
    ctx.fillRect(-11, -1 + bob, 3, 7);
    ctx.fillStyle = '#f2cf5c';
    ctx.fillRect(-10, 1 + bob, 1, 3);
  } else if (player.facing === 'left') {
    ctx.fillStyle = '#2d4454';
    ctx.fillRect(7, -2 + bob, 5, 9);
    ctx.fillStyle = '#6290ab';
    ctx.fillRect(8, -1 + bob, 3, 7);
    ctx.fillStyle = '#f2cf5c';
    ctx.fillRect(9, 1 + bob, 1, 3);
  }

  // 揮劍連擊弧光與武器殘影
  if (player.attackTimer > 0) {
    const progress = 1 - player.attackTimer / player.attackDuration;
    const baseAngle =
      player.facing === 'right'
        ? 0
        : player.facing === 'down'
          ? Math.PI / 2
          : player.facing === 'left'
            ? Math.PI
            : -Math.PI / 2;
    const flip = player.slashFlip || 1;
    const startA = baseAngle - flip * 1.1;
    const swingAngle = baseAngle + flip * (progress - 0.5) * 2.35;
    const arcR = weapon.range * 1.82;

    ctx.save();
    ctx.translate(0, -2);

    // 外層光暈弧
    ctx.strokeStyle = weapon.arc;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startA, swingAngle, flip < 0);
    ctx.stroke();

    // 內層鋒利白弧
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, arcR + 2, startA + flip * 0.25, swingAngle, flip < 0);
    ctx.stroke();

    // 高階武器閃爍火花
    if (player.weaponIndex >= 3) {
      const sx2 = Math.cos(swingAngle) * (arcR + 4);
      const sy2 = Math.sin(swingAngle) * (arcR + 4);
      ctx.fillStyle = weapon.spark;
      ctx.fillRect(sx2 - 3, sy2 - 3, 6, 6);
    }

    // 劍身本體
    ctx.rotate(swingAngle);
    drawWeaponBlade(ctx, weapon, arcR + 4);
    ctx.restore();
  }

  ctx.restore();
}

export function drawEnemy(ctx, enemy, camX, camY, time) {
  const ex = Math.round(enemy.x - camX);
  const ey = Math.round(enemy.y - camY);
  const hurt = enemy.hitFlash > 0;
  const bob = Math.floor(time * 5 + enemy.id) % 2;

  beginHiRes(ctx, ex, ey);

  if (enemy.type === 'boss') {
    // 震地光環警告
    if (enemy.slamWarning > 0) {
      const ratio = 1 - enemy.slamWarning / enemy.slamWarningMax;
      const r = 36 + ratio * 72;
      ctx.save();
      ctx.strokeStyle = enemy.phase === 2 ? 'rgba(255, 86, 64, 0.95)' : 'rgba(255, 208, 76, 0.92)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 4, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = enemy.phase === 2 ? 'rgba(255, 76, 56, 0.16)' : 'rgba(255, 208, 74, 0.14)';
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.fillRect(-26, 18, 52, 10);

    const bodyCol = hurt ? '#ffffff' : enemy.phase === 2 ? '#784442' : '#506357';
    const hiCol = hurt ? '#ffffff' : enemy.phase === 2 ? '#bd6859' : '#859c8b';
    const shadeCol = hurt ? '#ffffff' : enemy.phase === 2 ? '#4c2626' : '#334038';
    const coreCol = hurt ? '#fff6bf' : enemy.phase === 2 ? '#ff5f42' : '#5ff7c2';

    // 主軀幹與裝甲層
    ctx.fillStyle = shadeCol;
    ctx.fillRect(-24, -26 + bob * 2, 48, 46);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-22, -25 + bob * 2, 44, 42);
    ctx.fillStyle = hiCol;
    ctx.fillRect(-20, -23 + bob * 2, 40, 14);
    // 胸甲符文刻痕
    ctx.fillStyle = shadeCol;
    ctx.fillRect(-14, -10 + bob * 2, 28, 2);
    ctx.fillRect(-10, 6 + bob * 2, 20, 2);

    // 雙肩巨石拳甲
    ctx.fillStyle = shadeCol;
    ctx.fillRect(-33, -22 + bob * 2, 13, 28);
    ctx.fillRect(20, -22 + bob * 2, 13, 28);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-31, -20 + bob * 2, 10, 22);
    ctx.fillRect(21, -20 + bob * 2, 10, 22);
    ctx.fillStyle = hiCol;
    ctx.fillRect(-30, -20 + bob * 2, 8, 7);
    ctx.fillRect(22, -20 + bob * 2, 8, 7);

    // 發光核心寶石
    ctx.fillStyle = '#18211d';
    ctx.fillRect(-10, -8 + bob * 2, 20, 15);
    ctx.fillStyle = coreCol;
    ctx.fillRect(-7, -5 + bob * 2, 14, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -3 + bob * 2, 4, 3);

    // 雙眼
    ctx.fillStyle = coreCol;
    ctx.fillRect(-12, -19 + bob * 2, 7, 4);
    ctx.fillRect(5, -19 + bob * 2, 7, 4);

    // 古金王冠
    ctx.fillStyle = '#b58d31';
    ctx.fillRect(-16, -33 + bob * 2, 32, 7);
    ctx.fillStyle = '#f2d266';
    ctx.fillRect(-15, -32 + bob * 2, 30, 4);
    ctx.fillRect(-10, -39 + bob * 2, 6, 7);
    ctx.fillRect(4, -39 + bob * 2, 6, 7);
    ctx.fillRect(-3, -41 + bob * 2, 6, 9);
    ctx.restore();
    return;
  }

  // 小陰影
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(-10, 8, 20, 4);

  if (enemy.type === 'slime') {
    const sq = Math.floor(time * 6 + enemy.id) % 2;
    ctx.fillStyle = hurt ? '#ffffff' : '#269457';
    ctx.fillRect(-11 - sq, -4 + sq, 22 + sq * 2, 13 - sq);
    ctx.fillStyle = hurt ? '#ffffff' : '#3ed17d';
    ctx.fillRect(-10 - sq, -8 + sq, 20 + sq * 2, 12 - sq);
    ctx.fillRect(-8, -11 + sq, 16, 5);
    // 晶亮高光
    ctx.fillStyle = hurt ? '#fff' : '#a8ffca';
    ctx.fillRect(-6, -9 + sq, 6, 3);
    ctx.fillRect(-7, -6 + sq, 3, 2);
    // 眼睛
    ctx.fillStyle = '#143321';
    ctx.fillRect(-4, -2 + sq, 2, 4);
    ctx.fillRect(2, -2 + sq, 2, 4);
  } else if (enemy.type === 'bat') {
    const flap = Math.floor(time * 14 + enemy.id) % 2;
    ctx.fillStyle = hurt ? '#ffffff' : '#4a365c';
    ctx.fillRect(-6, -8, 12, 10);
    ctx.fillStyle = hurt ? '#ffffff' : '#6c5285';
    ctx.fillRect(-15, flap ? -11 : -4, 9, 6);
    ctx.fillRect(6, flap ? -11 : -4, 9, 6);
    ctx.fillRect(-18, flap ? -9 : -2, 3, 4);
    ctx.fillRect(15, flap ? -9 : -2, 3, 4);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(-4, -4, 2, 2);
    ctx.fillRect(2, -4, 2, 2);
  } else if (enemy.type === 'skeleton') {
    // 頭骨
    ctx.fillStyle = hurt ? '#ffffff' : '#ebe7d8';
    ctx.fillRect(-7, -16 + bob * 2, 14, 11);
    ctx.fillStyle = '#252120';
    ctx.fillRect(-4, -12 + bob * 2, 3, 4);
    ctx.fillRect(1, -12 + bob * 2, 3, 4);
    ctx.fillRect(-1, -7 + bob * 2, 2, 2);
    // 肋骨與破甲
    ctx.fillStyle = hurt ? '#ffffff' : '#cfc9b6';
    ctx.fillRect(-6, -5 + bob * 2, 12, 10);
    ctx.fillStyle = '#5c4b3b';
    ctx.fillRect(-5, 0 + bob * 2, 10, 2);
    // 殘鏽長刀
    ctx.fillStyle = '#8b9ba6';
    ctx.fillRect(8, -11 + bob * 2, 3, 16);
    ctx.fillStyle = '#d1e1eb';
    ctx.fillRect(8, -11 + bob * 2, 1, 14);
    ctx.fillStyle = '#6b4728';
    ctx.fillRect(6, 3 + bob * 2, 7, 2);
  } else if (enemy.type === 'golem') {
    ctx.fillStyle = hurt ? '#ffffff' : '#4a544e';
    ctx.fillRect(-12, -16 + bob * 2, 24, 24);
    ctx.fillStyle = hurt ? '#ffffff' : '#6d7a72';
    ctx.fillRect(-10, -14 + bob * 2, 20, 18);
    ctx.fillStyle = hurt ? '#ffffff' : '#9aa89e';
    ctx.fillRect(-9, -14 + bob * 2, 18, 6);
    ctx.fillStyle = '#68f7c6';
    ctx.fillRect(-5, -8 + bob * 2, 4, 3);
    ctx.fillRect(1, -8 + bob * 2, 4, 3);
    ctx.fillRect(-2, -1 + bob * 2, 4, 4);
    // 巨臂
    ctx.fillStyle = '#404742';
    ctx.fillRect(-16, -10 + bob * 2, 5, 14);
    ctx.fillRect(11, -10 + bob * 2, 5, 14);
  }

  // 受傷微型血條
  if (enemy.hp < enemy.maxHp) {
    const bw = 24;
    const bx = -bw / 2;
    const by = -23;
    ctx.fillStyle = '#141715';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = '#eb5454';
    ctx.fillRect(bx + 1, by + 1, Math.max(2, Math.round((bw - 2) * (enemy.hp / enemy.maxHp))), 3);
  }

  ctx.restore();
}
