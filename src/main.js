// 遊戲主程式：全螢幕 2× 精細像素渲染、狀態機、可點擊世界地圖與自動存檔
import { audio } from './audio.js';
import { CombatSystem } from './combat.js';
import { GAME_STATE, RENDER_SCALE, TILE, TILE_SIZE, WEAPONS } from './config.js';
import { GameMap } from './map.js';
import { Player } from './player.js';
import { drawEnemy, drawPlayer } from './sprites.js';
import { clearSave, getSaveSummary, loadGame, saveGame } from './storage.js';
import { UIController } from './ui.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const miniCanvas = document.getElementById('minimap-canvas');
const miniCtx = miniCanvas.getContext('2d');
const worldMapCanvas = document.getElementById('world-map-canvas');
const worldMapCtx = worldMapCanvas.getContext('2d');

const map = new GameMap();
const player = new Player();
const combat = new CombatSystem();

let state = GAME_STATE.TITLE;
let enemies = map.createInitialEnemies();
let bossDefeated = false;
let bossIntroPlayed = false;
let bossActive = false;
let playTime = 0;
let autoSaveTimer = 0;
let currentZoneId = '';
let time = 0;
let camX = 0;
let camY = 0;
let viewW = 176;
let viewH = 380;
let lastFrame = performance.now();

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  // 邏輯橫向約 11 格 (176px)，乘以 RENDER_SCALE=2 → 畫布 352px 寬（每格 32×32 超精細像素！）
  const logicalW = 176;
  const aspect = rect.height / rect.width;
  const logicalH = Math.max(220, Math.round(logicalW * aspect));
  const pixelW = logicalW * RENDER_SCALE;
  const pixelH = logicalH * RENDER_SCALE;
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  viewW = logicalW;
  viewH = logicalH;
  ctx.imageSmoothingEnabled = false;
}

function getGoalText() {
  if (bossDefeated) {
    const hasDragon = map.chests.find((c) => c.id === 'boss_dragonblade')?.opened;
    if (!hasDragon) return '已擊敗巨像！快去祭壇最北端領取「翡翠龍牙劍」。';
    return '已擊敗翡翠守護巨像！可自由探索剩餘的寶箱與迷霧。';
  }
  const outerOpen = map.getTile(28, 26) === TILE.OPEN_DOOR;
  const bossOpen = map.getTile(28, 12) === TILE.OPEN_DOOR;
  if (bossOpen) return '前往最北端古神祭壇，擊敗「翡翠守護巨像」！';
  if (outerOpen) return '在聖域取得最後鑰匙，開啟西側秘寶室或北方祭壇門。';
  return '前往西側翡翠林、東側破船遺跡與東南礦坑收集裝備與古紋鑰匙。';
}

function persistSave(showNotice = false) {
  const payload = {
    player: player.serialize(),
    map: map.serialize(),
    explorePct: map.getExplorePercent(),
    bossDefeated,
    bossIntroPlayed,
    playTime,
    defeatedEnemyIds: enemies.filter((e) => !e.alive).map((e) => e.id),
  };
  const ok = saveGame(payload);
  if (showNotice) {
    if (ok) {
      audio.saveChime();
      ui.showToast('進度已自動存檔', 1.6);
    } else {
      ui.showToast('存檔失敗（瀏覽器空間不足）', 2);
    }
  }
}

function startNewGame() {
  clearSave();
  map.resetWorld();
  player.reset();
  enemies = map.createInitialEnemies();
  combat.resetEffects();
  bossDefeated = false;
  bossIntroPlayed = false;
  bossActive = false;
  playTime = 0;
  currentZoneId = '';
  map.updateFog(player.x, player.y);
  snapCamera();
  setState(GAME_STATE.PLAYING);
  ui.showZoneBanner('低語海灘');
  persistSave(false);
  ui.startDialog(
    '冒險啟程',
    [
      '海風拂面，你甦醒於失落之島的全螢幕精細像素世界！',
      '點擊右上角「小地圖」可展開完整世界地圖；往北找「守島長老」聊聊吧。',
    ],
    () => {
      if (state === GAME_STATE.DIALOG) setState(GAME_STATE.PLAYING);
    }
  );
  setState(GAME_STATE.DIALOG);
}

function continueSavedGame() {
  const data = loadGame();
  if (!data) {
    startNewGame();
    return;
  }
  map.resetWorld();
  player.reset();
  enemies = map.createInitialEnemies();
  combat.resetEffects();

  player.deserialize(data.player);
  map.deserialize(data.map);
  bossDefeated = Boolean(data.bossDefeated);
  bossIntroPlayed = Boolean(data.bossIntroPlayed);
  bossActive = false;
  playTime = Number(data.playTime) || 0;

  if (Array.isArray(data.defeatedEnemyIds)) {
    const dead = new Set(data.defeatedEnemyIds);
    for (const e of enemies) {
      if (dead.has(e.id)) e.alive = false;
    }
  }

  map.updateFog(player.x, player.y);
  snapCamera();
  currentZoneId = map.getZoneAt(player.x, player.y).id;
  setState(GAME_STATE.PLAYING);
  ui.showToast('已讀取上次冒險進度', 1.8);
}

function setState(next) {
  state = next;
  ui.syncState(state, {
    player,
    explorePct: map.getExplorePercent(),
    chestStats: map.getChestStats(),
    playTime,
    saveSummary: state === GAME_STATE.TITLE ? getSaveSummary() : null,
    goalText: getGoalText(),
  });
}

function tryInteract() {
  const front = player.getFrontTile();
  const stand = player.getStandingTile();
  let hit = map.findInteractable(front.tx, front.ty);
  if (!hit) {
    const adjDirs = [
      [0, 0],
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [dx, dy] of adjDirs) {
      const candidate = map.findInteractable(stand.tx + dx, stand.ty + dy);
      if (candidate) {
        hit = candidate;
        break;
      }
    }
  }
  if (!hit) return false;

  if (hit.kind === 'chest') {
    const chest = hit.target;
    chest.opened = true;
    audio.chestOpen();
    combat.spawnBurst((chest.tx + 0.5) * TILE_SIZE, (chest.ty + 0.5) * TILE_SIZE, '#ffe16e', 18, 60);

    const lines = [`打開寶箱！獲得了：${chest.label}。`];
    const rw = chest.rewards || {};
    if (rw.coins) player.coins += rw.coins;
    if (rw.potions) player.potions += rw.potions;
    if (rw.keys) {
      player.keys += rw.keys;
      audio.pickupKey();
    }
    if (Number.isFinite(rw.weaponIndex)) {
      const eq = player.equipIfStronger(rw.weaponIndex);
      if (eq) {
        audio.equipWeapon();
        lines.push(`已自動裝備【${eq.name}】，攻擊力提升為 ${player.getAtk()}！`);
        ui.showToast(`裝備升級：${eq.name}`, 2.5);
      } else {
        const wName = WEAPONS[rw.weaponIndex]?.name || '武器';
        lines.push(`你已持有更強的裝備，保留原武器（${wName}）。`);
      }
    } else if (rw.keys) {
      ui.showToast(`取得古紋鑰匙 (${player.keys})`, 2.2);
    }

    persistSave(false);
    setState(GAME_STATE.DIALOG);
    ui.startDialog('發現寶箱', lines, () => {
      if (state === GAME_STATE.DIALOG) setState(GAME_STATE.PLAYING);
    });
    return true;
  }

  if (hit.kind === 'door') {
    const door = hit.target;
    if (player.keys > 0) {
      player.keys -= 1;
      map.openDoorAt(door.tx, door.ty);
      audio.doorUnlock();
      combat.spawnBurst((door.tx + 0.5) * TILE_SIZE, (door.ty + 0.5) * TILE_SIZE, '#f7d66b', 18, 55);
      ui.showToast(`已開啟：${door.name}`, 2.2);
      persistSave(false);
      return true;
    }
    audio.uiClick();
    setState(GAME_STATE.DIALOG);
    ui.startDialog(
      door.name,
      ['厚重的青銅門被古老符文鎖住了。', '似乎需要「古紋鑰匙」才能開啟。'],
      () => {
        if (state === GAME_STATE.DIALOG) setState(GAME_STATE.PLAYING);
      }
    );
    return true;
  }

  if (hit.kind === 'tablet') {
    audio.uiClick();
    setState(GAME_STATE.DIALOG);
    ui.startDialog(hit.target.speaker, hit.target.lines, () => {
      if (state === GAME_STATE.DIALOG) setState(GAME_STATE.PLAYING);
    });
    return true;
  }

  if (hit.kind === 'npc') {
    const npc = hit.target;
    const isRepeat = npc.talked && npc.repeatLines;
    const lines = isRepeat ? npc.repeatLines : npc.lines;
    npc.talked = true;
    audio.uiClick();
    setState(GAME_STATE.DIALOG);
    ui.startDialog(npc.speaker, lines, () => {
      if (npc.id === 'explorer' && !npc.giftGiven) {
        npc.giftGiven = true;
        player.potions += 1;
        audio.pickupKey();
        ui.showToast('獲得補血藥水 x1', 2.2);
      }
      persistSave(false);
      if (state === GAME_STATE.DIALOG) setState(GAME_STATE.PLAYING);
    });
    return true;
  }

  if (hit.kind === 'spring') {
    if (player.hp < player.maxHp) {
      player.hp = player.maxHp;
      audio.springHeal();
      combat.spawnBurst(player.x, player.y, '#70fff0', 18, 52);
      combat.spawnFloatText(player.x, player.y - 12, 'FULL HP', '#8cfff5', 8);
      ui.showToast('生命聖泉治癒了所有傷勢！', 2.2);
      persistSave(false);
    } else {
      ui.showToast('生命聖泉散發著柔和光輝', 1.6);
    }
    return true;
  }

  return false;
}

function handlePotion() {
  if (player.potions <= 0) {
    ui.showToast('沒有補血藥水了', 1.4);
    audio.uiClick();
    return;
  }
  if (player.hp >= player.maxHp) {
    ui.showToast('生命值已滿', 1.2);
    audio.uiClick();
    return;
  }
  const healed = player.usePotion();
  audio.healPotion();
  combat.spawnBurst(player.x, player.y, '#73f79b', 14, 48);
  combat.spawnFloatText(player.x, player.y - 14, `+${healed}`, '#7bffa3', 9);
  ui.showToast(`回復 ${healed} HP`, 1.4);
  persistSave(false);
  if (state === GAME_STATE.MENU) setState(GAME_STATE.MENU);
}

const ui = new UIController({
  onContinue: () => continueSavedGame(),
  onNewGame: () => startNewGame(),
  onRespawn: () => {
    player.respawnAtCamp();
    bossActive = false;
    map.updateFog(player.x, player.y);
    snapCamera();
    setState(GAME_STATE.PLAYING);
    ui.showToast('已在低語海灘營地甦醒', 1.8);
    persistSave(false);
  },
  onVictoryContinue: () => setState(GAME_STATE.PLAYING),
  onResume: () => setState(GAME_STATE.PLAYING),
  onReturnTitle: () => {
    persistSave(false);
    setState(GAME_STATE.TITLE);
  },
  onSave: () => {
    if (state === GAME_STATE.PLAYING || state === GAME_STATE.MENU) persistSave(true);
  },
  onToggleMap: () => {
    if (state === GAME_STATE.PLAYING || state === GAME_STATE.MENU) {
      audio.uiClick();
      setState(GAME_STATE.MAP);
    } else if (state === GAME_STATE.MAP) {
      audio.uiClick();
      setState(GAME_STATE.PLAYING);
    }
  },
  onToggleMenu: () => {
    if (state === GAME_STATE.PLAYING) {
      audio.uiClick();
      setState(GAME_STATE.MENU);
    } else if (state === GAME_STATE.MENU || state === GAME_STATE.MAP) {
      audio.uiClick();
      setState(GAME_STATE.PLAYING);
    }
  },
  onButtonA: () => {
    if (state === GAME_STATE.TITLE) {
      if (loadGame()) continueSavedGame();
      else startNewGame();
      return;
    }
    if (state === GAME_STATE.MAP) {
      audio.uiClick();
      setState(GAME_STATE.PLAYING);
      return;
    }
    if (state === GAME_STATE.DIALOG) {
      ui.advanceDialog();
      return;
    }
    if (state === GAME_STATE.PLAYING) {
      if (tryInteract()) return;
      if (player.startAttack()) audio.swordSlash();
    }
  },
  onButtonB: () => {
    if (state === GAME_STATE.MAP) {
      audio.uiClick();
      setState(GAME_STATE.PLAYING);
      return;
    }
    if (state === GAME_STATE.DIALOG) {
      ui.advanceDialog();
      return;
    }
    if (state === GAME_STATE.MENU || state === GAME_STATE.PLAYING) {
      handlePotion();
    }
  },
});

function snapCamera() {
  const maxX = Math.max(0, map.width * TILE_SIZE - viewW);
  const maxY = Math.max(0, map.height * TILE_SIZE - viewH);
  camX = Math.max(0, Math.min(maxX, player.x - viewW / 2));
  camY = Math.max(0, Math.min(maxY, player.y - viewH / 2));
}

function updateCamera(dt) {
  const maxX = Math.max(0, map.width * TILE_SIZE - viewW);
  const maxY = Math.max(0, map.height * TILE_SIZE - viewH);
  const tx = Math.max(0, Math.min(maxX, player.x - viewW / 2));
  const ty = Math.max(0, Math.min(maxY, player.y - viewH / 2));
  const smooth = 1 - Math.pow(0.0004, dt);
  camX += (tx - camX) * smooth;
  camY += (ty - camY) * smooth;
}

function getActiveBoss() {
  const boss = enemies.find((e) => e.isBoss && e.alive);
  if (!boss) return null;
  return bossActive ? boss : null;
}

function update(dt) {
  time += dt;
  ui.updateTimers(dt, state === GAME_STATE.DIALOG);
  combat.updateEffects(dt);

  if (state === GAME_STATE.TITLE) {
    const maxX = Math.max(0, map.width * TILE_SIZE - viewW);
    const maxY = Math.max(0, map.height * TILE_SIZE - viewH);
    const swayX = Math.sin(time * 0.4) * 24;
    camX = Math.max(0, Math.min(maxX, 28.5 * TILE_SIZE - viewW / 2 + swayX));
    camY = Math.max(0, Math.min(maxY, 45.8 * TILE_SIZE - viewH / 2));
    return;
  }

  if (state !== GAME_STATE.PLAYING) return;

  playTime += dt;
  autoSaveTimer += dt;
  if (autoSaveTimer >= 15) {
    autoSaveTimer = 0;
    persistSave(false);
  }

  if (combat.hitstop > 0) return;

  const inputVec = ui.getInputVector();
  player.update(dt, inputVec, map);
  map.updateFog(player.x, player.y);

  const zone = map.getZoneAt(player.x, player.y);
  if (zone.id !== currentZoneId) {
    currentZoneId = zone.id;
    ui.showZoneBanner(zone.name);
  }

  const boss = enemies.find((e) => e.isBoss && e.alive);
  if (boss && player.y < 11.6 * TILE_SIZE && player.x > 17.5 * TILE_SIZE && player.x < 38.5 * TILE_SIZE) {
    if (!bossActive) {
      bossActive = true;
      audio.bossRoar();
      combat.addShake(3.8, 0.25);
      if (!bossIntroPlayed) {
        bossIntroPlayed = true;
        setState(GAME_STATE.DIALOG);
        ui.startDialog(
          '翡翠守護巨像',
          ['「闖入聖壇的旅人……展現你的覺悟吧！」', '留意巨像腳下的光環警示，閃避震地並抓住空檔揮劍反擊！'],
          () => {
            if (state === GAME_STATE.DIALOG) setState(GAME_STATE.PLAYING);
          }
        );
        return;
      }
    }
  } else if (boss && player.y > 13.5 * TILE_SIZE) {
    bossActive = false;
  }

  combat.checkPlayerSwordHits(player, enemies, map, {
    onLevelUp: (lv) => {
      ui.showToast(`升級了！LV ${lv}（生命已回滿）`, 2.4);
      persistSave(false);
    },
    onEnemyDefeated: () => persistSave(false),
    onBossDefeated: () => {
      bossDefeated = true;
      bossActive = false;
      audio.victoryFanfare();
      persistSave(false);
      setTimeout(() => setState(GAME_STATE.VICTORY), 650);
    },
  });

  combat.updateEnemies(dt, player, enemies, map, bossActive, {
    onBossPhase2: () => ui.showToast('巨像進入狂怒狀態！', 2.2),
    onPlayerHurt: (hp) => {
      if (hp <= 0) {
        audio.gameOver();
        persistSave(false);
        setState(GAME_STATE.GAMEOVER);
      }
    },
  });

  updateCamera(dt);
  ui.updateHUD(player, map.getExplorePercent(), getActiveBoss());
}

function render() {
  const shake = combat.getShakeOffset();
  const rx = Math.round((camX + shake.x) * RENDER_SCALE) / RENDER_SCALE;
  const ry = Math.round((camY + shake.y) * RENDER_SCALE) / RENDER_SCALE;

  ctx.save();
  ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
  ctx.fillStyle = '#0d1915';
  ctx.fillRect(0, 0, viewW, viewH);

  const isTitle = state === GAME_STATE.TITLE;
  map.render(ctx, rx, ry, viewW, viewH, time, isTitle);

  const actors = [];
  actors.push({ y: player.y, draw: () => drawPlayer(ctx, player, rx, ry, time) });
  for (const e of enemies) {
    if (!e.alive) continue;
    const etx = Math.floor(e.x / TILE_SIZE);
    const ety = Math.floor(e.y / TILE_SIZE);
    if (!isTitle && map.fog[ety * map.width + etx] < 2) continue;
    actors.push({ y: e.y, draw: () => drawEnemy(ctx, e, rx, ry, time) });
  }
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  combat.renderEffects(ctx, rx, ry);
  if (!isTitle) {
    map.renderLightingAndFog(ctx, rx, ry, viewW, viewH, time);
    map.renderMinimap(miniCtx, player, time);
  }
  ctx.restore();

  if (state === GAME_STATE.MAP) {
    const bossAlive = enemies.some((e) => e.isBoss && e.alive);
    map.renderWorldMap(worldMapCtx, player, time, bossAlive);
  }
}

function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
map.updateFog(player.x, player.y);
snapCamera();
setState(GAME_STATE.TITLE);
requestAnimationFrame(loop);
