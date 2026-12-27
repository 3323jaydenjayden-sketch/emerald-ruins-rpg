// 遊戲主程式：狀態機、動態畫布比例、主迴圈、互動流程與自動存檔整合
import { audio } from './audio.js';
import { CombatSystem } from './combat.js';
import { GAME_STATE, TILE, TILE_SIZE, WEAPONS } from './config.js';
import { GameMap } from './map.js';
import { Player } from './player.js';
import { drawEnemy, drawPlayer } from './sprites.js';
import { clearSave, getSaveSummary, loadGame, saveGame } from './storage.js';
import { UIController } from './ui.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const miniCanvas = document.getElementById('minimap-canvas');
const miniCtx = miniCanvas.getContext('2d');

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
let viewW = 208;
let viewH = 290;
let lastFrame = performance.now();

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  // 固定邏輯橫向約 13 格磚塊 (208px)，確保手機直式像素顆粒清晰且不拉伸
  const targetW = 208;
  const aspect = rect.height / rect.width;
  const targetH = Math.max(180, Math.round(targetW * aspect));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  viewW = canvas.width;
  viewH = canvas.height;
  ctx.imageSmoothingEnabled = false;
}

function getGoalText() {
  if (bossDefeated) return '已擊敗翡翠守護巨像！可自由探索剩餘的寶箱與迷霧。';
  const outerOpen = map.getTile(22, 23) === TILE.OPEN_DOOR;
  const bossOpen = map.getTile(22, 11) === TILE.OPEN_DOOR;
  if (bossOpen) return '前往最北端古神祭壇，擊敗「翡翠守護巨像」！';
  if (outerOpen) return '在聖域取得最後鑰匙，可開啟西側秘寶室或北方祭壇門。';
  return '前往西側翡翠林與東側破船遺跡尋找古紋鑰匙，開啟北方大門。';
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
    ['海風拂面，你甦醒於傳說中的失落之島。', '往北走找「守島長老」聊聊，或先打開東邊的補給寶箱！'],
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
    playTime,
    saveSummary: state === GAME_STATE.TITLE ? getSaveSummary() : null,
    goalText: getGoalText(),
  });
}

function tryInteract() {
  const front = player.getFrontTile();
  const stand = player.getStandingTile();
  // 先檢查面向格，再檢查腳下（聖泉等），確保手機觸控判定直覺好按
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
    combat.spawnBurst(
      (chest.tx + 0.5) * TILE_SIZE,
      (chest.ty + 0.5) * TILE_SIZE,
      '#ffe16e',
      16,
      58
    );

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
      combat.spawnBurst(
        (door.tx + 0.5) * TILE_SIZE,
        (door.ty + 0.5) * TILE_SIZE,
        '#f7d66b',
        18,
        55
      );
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
  combat.spawnBurst(player.x, player.y, '#73f79b', 12, 46);
  combat.spawnFloatText(player.x, player.y - 14, `+${healed}`, '#7bffa3', 9);
  ui.showToast(`回復 ${healed} HP`, 1.4);
  persistSave(false);
  if (state === GAME_STATE.MENU) {
    setState(GAME_STATE.MENU);
  }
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
  onVictoryContinue: () => {
    setState(GAME_STATE.PLAYING);
  },
  onResume: () => {
    setState(GAME_STATE.PLAYING);
  },
  onReturnTitle: () => {
    persistSave(false);
    setState(GAME_STATE.TITLE);
  },
  onSave: () => {
    if (state === GAME_STATE.PLAYING || state === GAME_STATE.MENU) {
      persistSave(true);
    }
  },
  onToggleMenu: () => {
    if (state === GAME_STATE.PLAYING) {
      audio.uiClick();
      setState(GAME_STATE.MENU);
    } else if (state === GAME_STATE.MENU) {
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
    if (state === GAME_STATE.DIALOG) {
      ui.advanceDialog();
      return;
    }
    if (state === GAME_STATE.PLAYING) {
      // 優先檢查是否正在互動（寶箱/門/NPC/石碑/聖泉），否則揮劍攻擊
      if (tryInteract()) return;
      if (player.startAttack()) {
        audio.swordSlash();
      }
    }
  },
  onButtonB: () => {
    if (state === GAME_STATE.DIALOG) {
      ui.advanceDialog();
      return;
    }
    if (state === GAME_STATE.MENU) {
      handlePotion();
      return;
    }
    if (state === GAME_STATE.PLAYING) {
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
  const smooth = 1 - Math.pow(0.0005, dt);
  camX += (tx - camX) * smooth;
  camY += (ty - camY) * smooth;
}

function getActiveBoss() {
  const boss = enemies.find((e) => e.isBoss && e.alive);
  if (!boss) return null;
  if (bossActive) return boss;
  return null;
}

function update(dt) {
  time += dt;
  ui.updateTimers(dt, state === GAME_STATE.DIALOG);
  combat.updateEffects(dt);

  if (state === GAME_STATE.TITLE) {
    // 標題背景以營地為中心緩慢微幅環視（暫時擴大視野讓背景海岸與營地更明亮完整）
    const maxX = Math.max(0, map.width * TILE_SIZE - viewW);
    const maxY = Math.max(0, map.height * TILE_SIZE - viewH);
    const swayX = Math.sin(time * 0.45) * 18;
    camX = Math.max(0, Math.min(maxX, 22.5 * TILE_SIZE - viewW / 2 + swayX));
    camY = Math.max(0, Math.min(maxY, 34.8 * TILE_SIZE - viewH / 2));
    return;
  }

  if (state !== GAME_STATE.PLAYING) {
    return;
  }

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

  // 區域標題切換
  const zone = map.getZoneAt(player.x, player.y);
  if (zone.id !== currentZoneId) {
    currentZoneId = zone.id;
    ui.showZoneBanner(zone.name);
  }

  // 進入北方古神祭壇觸發 Boss 戰
  const boss = enemies.find((e) => e.isBoss && e.alive);
  if (boss && player.y < 10.6 * TILE_SIZE && player.x > 13.5 * TILE_SIZE && player.x < 30.5 * TILE_SIZE) {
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
  } else if (boss && player.y > 12.2 * TILE_SIZE) {
    bossActive = false;
  }

  combat.checkPlayerSwordHits(player, enemies, map, {
    onLevelUp: (lv) => {
      ui.showToast(`升級了！LV ${lv}（生命已回滿）`, 2.4);
      persistSave(false);
    },
    onEnemyDefeated: () => {
      persistSave(false);
    },
    onBossDefeated: () => {
      bossDefeated = true;
      bossActive = false;
      audio.victoryFanfare();
      persistSave(false);
      setTimeout(() => {
        setState(GAME_STATE.VICTORY);
      }, 650);
    },
  });

  combat.updateEnemies(dt, player, enemies, map, bossActive, {
    onBossPhase2: () => {
      ui.showToast('巨像進入狂怒狀態！', 2.2);
    },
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
  const rx = Math.round(camX + shake.x);
  const ry = Math.round(camY + shake.y);

  ctx.fillStyle = '#101d19';
  ctx.fillRect(0, 0, viewW, viewH);

  const isTitle = state === GAME_STATE.TITLE;
  map.render(ctx, rx, ry, viewW, viewH, time, isTitle);

  // 依 Y 座標排序繪製角色與怪物，呈現正確遮擋前後感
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
}

function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// 初始化
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
map.updateFog(player.x, player.y);
snapCamera();
setState(GAME_STATE.TITLE);
requestAnimationFrame(loop);
