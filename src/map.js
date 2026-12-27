// 地圖建置、戰爭迷霧、互動物件（寶箱/石碑/NPC/門）與小地圖繪製
import {
  COLORS,
  ENEMY_TYPES,
  MAP_H,
  MAP_W,
  SOLID_TILES,
  TILE,
  TILE_SIZE,
  VISION_RADIUS,
  ZONES,
} from './config.js';
import { drawChest, drawNpc, drawTablet, drawTile } from './sprites.js';

export class GameMap {
  constructor() {
    this.width = MAP_W;
    this.height = MAP_H;
    this.tiles = [];
    // 0: 未探索, 1: 已記憶（半暗）, 2: 當前視野
    this.fog = new Uint8Array(MAP_W * MAP_H);
    this.chests = [];
    this.tablets = [];
    this.npcs = [];
    this.doors = [];
    this.torches = [];
    this.exploredCount = 0;
    this.totalLandTiles = 1;
    this.resetWorld();
  }

  resetWorld() {
    this.tiles = Array.from({ length: this.height }, () =>
      Array.from({ length: this.width }, () => TILE.WATER)
    );
    this.fog.fill(0);
    this.chests = [];
    this.tablets = [];
    this.npcs = [];
    this.doors = [];
    this.torches = [];

    this._buildIsland();
    this._placeObjects();
    this._countTorchesAndLand();
  }

  _fill(x1, y1, x2, y2, tile) {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        if (this.inBounds(x, y)) this.tiles[y][x] = tile;
      }
    }
  }

  _border(x1, y1, x2, y2, tile) {
    for (let x = x1; x <= x2; x++) {
      if (this.inBounds(x, y1)) this.tiles[y1][x] = tile;
      if (this.inBounds(x, y2)) this.tiles[y2][x] = tile;
    }
    for (let y = y1; y <= y2; y++) {
      if (this.inBounds(x1, y)) this.tiles[y][x1] = tile;
      if (this.inBounds(x2, y)) this.tiles[y][x2] = tile;
    }
  }

  _buildIsland() {
    // 深海背景
    this._fill(0, 0, this.width - 1, this.height - 1, TILE.DEEP_WATER);
    this._fill(1, 1, this.width - 2, this.height - 2, TILE.WATER);

    // 主島沙灘與草地輪廓
    this._fill(2, 2, 41, 41, TILE.SAND);
    this._fill(3, 18, 40, 39, TILE.GRASS);

    // 南部海岸花草與海灘層次
    this._fill(12, 38, 30, 40, TILE.SAND);
    this._fill(15, 36, 29, 38, TILE.SAND);
    this._fill(14, 31, 29, 35, TILE.GRASS);
    for (let i = 0; i < 16; i++) {
      const fx = 14 + ((i * 7) % 15);
      const fy = 26 + ((i * 5) % 10);
      if (this.getTile(fx, fy) === TILE.GRASS) this.tiles[fy][fx] = TILE.FLOWER;
    }

    // 南側營地小徑
    this._fill(21, 24, 23, 37, TILE.PATH);
    this._fill(6, 33, 37, 34, TILE.PATH);
    this._fill(20, 35, 24, 37, TILE.PATH);
    this.tiles[35][20] = TILE.TORCH;
    this.tiles[35][24] = TILE.TORCH;

    // ── 西側：迷霧翡翠林 (x: 3..11, y: 18..38) ──
    this._fill(2, 17, 12, 39, TILE.FOREST);
    // 林間空地 1（入口與石碑）
    this._fill(7, 29, 11, 36, TILE.GRASS);
    this._fill(7, 33, 11, 34, TILE.PATH);
    this.tiles[31][9] = TILE.FLOWER;
    this.tiles[35][8] = TILE.FLOWER;
    // 林間空地 2（古鐵短劍寶箱）
    this._fill(4, 29, 6, 34, TILE.GRASS);
    this._fill(4, 32, 7, 33, TILE.GRASS);
    this.tiles[30][4] = TILE.FLOWER;
    // 往北通道與林間北谷（鑰匙 1）
    this._fill(7, 24, 8, 29, TILE.PATH);
    this._fill(4, 19, 10, 25, TILE.GRASS);
    this.tiles[21][5] = TILE.FLOWER;
    this.tiles[24][9] = TILE.FLOWER;
    this.tiles[22][7] = TILE.FOREST; // 中心裝飾古樹，繞行有探索感
    // 西林與南營地之間的自然樹籬（保留 y=33..34 通路）
    this._fill(12, 24, 12, 32, TILE.FOREST);
    this._fill(12, 35, 12, 39, TILE.FOREST);
    // 確保營地主路連接西林
    this._fill(11, 33, 13, 34, TILE.PATH);

    // ── 東側：珊瑚破船遺跡 (x: 33..40, y: 18..38) ──
    // 南營地與東遺跡之間的水道（僅木橋可過）
    this._fill(31, 24, 32, 40, TILE.WATER);
    this._fill(31, 33, 32, 34, TILE.BRIDGE);
    // 沙岸遺跡區
    this._fill(33, 19, 40, 38, TILE.SAND);
    this._fill(34, 20, 39, 36, TILE.FLOOR);
    // 斷裂遺跡矮牆與柱子（確保所有角落可繞行）
    this._fill(35, 29, 38, 29, TILE.WALL);
    this._fill(34, 25, 36, 25, TILE.WALL);
    this.tiles[27][38] = TILE.PILLAR;
    this.tiles[32][34] = TILE.TORCH;
    this.tiles[22][39] = TILE.TORCH;
    this.tiles[35][39] = TILE.WATER; // 小水窪
    this.tiles[36][39] = TILE.WATER;
    // 通路連接木橋
    this._fill(30, 33, 35, 34, TILE.PATH);
    this._fill(30, 33, 30, 34, TILE.PATH);
    this._fill(31, 33, 32, 34, TILE.BRIDGE);
    this._fill(33, 33, 34, 34, TILE.FLOOR);

    // ── 中央北側隔牆（y = 17, 23，避免繞牆卡關或偷渡） ──
    this._fill(1, 17, 12, 17, TILE.WALL);
    this._fill(32, 17, 42, 17, TILE.WALL);
    // 外環聖域南牆與上鎖大門
    this._fill(12, 23, 32, 23, TILE.WALL);
    this.tiles[23][22] = TILE.DOOR;
    this.doors.push({ id: 'outer_gate', tx: 22, ty: 23, name: '外環遺跡大門' });
    this.tiles[24][20] = TILE.TORCH;
    this.tiles[24][24] = TILE.TORCH;

    // ── 外環石柱聖域 (x: 13..31, y: 12..22) ──
    this._fill(12, 11, 32, 22, TILE.FLOOR);
    this._border(12, 11, 32, 23, TILE.WALL);
    this.tiles[23][22] = TILE.DOOR; // 保留南門

    // 聖域石柱與裝飾
    this.tiles[15][16] = TILE.PILLAR;
    this.tiles[19][16] = TILE.PILLAR;
    this.tiles[15][27] = TILE.PILLAR;
    this.tiles[19][27] = TILE.PILLAR;
    this.tiles[18][22] = TILE.SPRING; // 生命聖泉！
    this.tiles[12][20] = TILE.TORCH;
    this.tiles[12][24] = TILE.TORCH;
    this.tiles[21][14] = TILE.TORCH;
    this.tiles[21][30] = TILE.TORCH;

    // 聖域東側矮牆區（守護鑰匙 3）
    this._fill(26, 13, 26, 16, TILE.WALL);
    this.tiles[17][26] = TILE.FLOOR;
    this.tiles[13][26] = TILE.FLOOR;

    // ── 西側：星紋秘寶室 (x: 3..11, y: 4..16) ──
    this._fill(2, 3, 12, 17, TILE.WALL);
    this._fill(3, 4, 11, 16, TILE.FLOOR);
    // 秘寶室門（連接外環聖域）
    this.tiles[14][12] = TILE.DOOR;
    this.doors.push({ id: 'vault_door', tx: 12, ty: 14, name: '星紋秘寶室大門' });
    this.tiles[5][4] = TILE.TORCH;
    this.tiles[5][10] = TILE.TORCH;
    this.tiles[15][4] = TILE.TORCH;
    this.tiles[15][10] = TILE.TORCH;
    this.tiles[9][5] = TILE.PILLAR;
    this.tiles[9][9] = TILE.PILLAR;

    // ── 最北側：古神祭壇 (Boss 區, x: 14..30, y: 2..10) ──
    this._fill(13, 1, 31, 11, TILE.WALL);
    this._fill(14, 2, 30, 10, TILE.FLOOR);
    // Boss 門
    this.tiles[11][22] = TILE.DOOR;
    this.doors.push({ id: 'boss_door', tx: 22, ty: 11, name: '古神祭壇封印門' });
    // 祭壇地板紋樣
    this._fill(19, 3, 25, 7, TILE.ALTAR);
    this.tiles[4][16] = TILE.PILLAR;
    this.tiles[4][28] = TILE.PILLAR;
    this.tiles[8][16] = TILE.PILLAR;
    this.tiles[8][28] = TILE.PILLAR;
    this.tiles[3][15] = TILE.TORCH;
    this.tiles[3][29] = TILE.TORCH;
    this.tiles[9][15] = TILE.TORCH;
    this.tiles[9][29] = TILE.TORCH;
  }

  _placeObjects() {
    // 寶箱：涵蓋藥水、金幣、3 把鑰匙、3 階武器升級
    this.chests = [
      {
        id: 'camp_starter',
        tx: 26,
        ty: 36,
        opened: false,
        rewards: { potions: 1, coins: 20 },
        label: '補血藥水 x1 與 20 金幣',
      },
      {
        id: 'forest_sword',
        tx: 5,
        ty: 30,
        opened: false,
        rewards: { weaponIndex: 1, coins: 15 },
        label: '古鐵短劍 (ATK+4) 與 15 金幣',
      },
      {
        id: 'forest_key',
        tx: 5,
        ty: 20,
        opened: false,
        rewards: { keys: 1, coins: 25 },
        label: '古紋鑰匙 x1 與 25 金幣',
      },
      {
        id: 'forest_pot',
        tx: 10,
        ty: 21,
        opened: false,
        rewards: { potions: 1, coins: 12 },
        label: '補血藥水 x1 與 12 金幣',
      },
      {
        id: 'coast_sword',
        tx: 38,
        ty: 31,
        opened: false,
        rewards: { weaponIndex: 2, coins: 20 },
        label: '精鋼寬劍 (ATK+7) 與 20 金幣',
      },
      {
        id: 'coast_key',
        tx: 37,
        ty: 21,
        opened: false,
        rewards: { keys: 1, coins: 35 },
        label: '古紋鑰匙 x1 與 35 金幣',
      },
      {
        id: 'coast_pot',
        tx: 34,
        ty: 22,
        opened: false,
        rewards: { potions: 1, coins: 18 },
        label: '補血藥水 x1 與 18 金幣',
      },
      {
        id: 'outer_key',
        tx: 29,
        ty: 14,
        opened: false,
        rewards: { keys: 1, coins: 40 },
        label: '古紋鑰匙 x1 與 40 金幣',
      },
      {
        id: 'outer_pot',
        tx: 29,
        ty: 20,
        opened: false,
        rewards: { potions: 1, coins: 25 },
        label: '補血藥水 x1 與 25 金幣',
      },
      {
        id: 'vault_mythril',
        tx: 7,
        ty: 6,
        opened: false,
        rewards: { weaponIndex: 3, coins: 60 },
        label: '秘銀聖劍 (ATK+12) 與 60 金幣',
      },
      {
        id: 'vault_pots',
        tx: 10,
        ty: 6,
        opened: false,
        rewards: { potions: 2, coins: 50 },
        label: '補血藥水 x2 與 50 金幣',
      },
    ];

    // 石碑（線索與世界觀）
    this.tablets = [
      {
        id: 'tablet_forest',
        tx: 9,
        ty: 30,
        speaker: '青苔石碑',
        lines: [
          '「迷霧遮蔽了北方的古神祭壇，唯有三枚古紋鑰匙能解開封印。」',
          '「西林深處藏有一枚鑰匙，古鐵短劍則靜臥在西南的林間空地。」',
        ],
      },
      {
        id: 'tablet_coast',
        tx: 36,
        ty: 35,
        speaker: '潮蝕石碑',
        lines: [
          '「破船的遺物已散落東岸遺跡，枯骨守衛仍守著第二枚古紋鑰匙。」',
          '「取得足夠力量後，便前往中央北方的外環遺跡大門吧。」',
        ],
      },
      {
        id: 'tablet_outer',
        tx: 18,
        ty: 20,
        speaker: '太陽石碑',
        lines: [
          '「中央的『生命聖泉』能治癒旅人的傷痕，靠近並按 A 即可汲飲。」',
          '「東隅的石紋衛兵守護著最後一枚鑰匙；西側秘寶室則封存著傳說聖劍。」',
        ],
      },
      {
        id: 'tablet_vault',
        tx: 7,
        ty: 12,
        speaker: '星紋石碑',
        lines: [
          '「翡翠巨像震地前會浮現光環警示，善用石柱與側移閃避衝擊。」',
          '「當巨像陷入狂怒（半血以下）時，持秘銀聖劍把握間隙反擊吧！」',
        ],
      },
    ];

    // NPC（提供主線指引與補給）
    this.npcs = [
      {
        id: 'elder',
        tx: 22,
        ty: 34,
        variant: 'elder',
        speaker: '守島長老',
        talked: false,
        lines: [
          '年輕的探險家，你終於醒來了。這座失落之島已被迷霧籠罩百年。',
          '去「西側翡翠林」與「東側破船遺跡」尋找古紋鑰匙，開啟北方外環聖域。',
          '集齊三把鑰匙後，就能打開秘寶室與最北端的古神祭壇。東邊營地有個寶箱先拿吧！',
        ],
      },
      {
        id: 'explorer',
        tx: 34,
        ty: 31,
        variant: 'explorer',
        speaker: '流浪探險家',
        talked: false,
        giftGiven: false,
        lines: [
          '哇，居然還有人能橫渡木橋來到東岸！',
          '遺跡裡有精鋼寬劍與第二把鑰匙，枯骨守衛動作不慢，記得揮劍拉開距離。',
          '這瓶補血藥水送你防身，危急時按 B 鍵（或 E 鍵）就能馬上喝下！',
        ],
        repeatLines: [
          '秘銀聖劍就鎖在聖域西側的秘寶室裡，別急著空手挑戰北方巨像喔！',
        ],
      },
    ];
  }

  _countTorchesAndLand() {
    this.torches = [];
    let land = 0;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const t = this.tiles[y][x];
        if (t === TILE.TORCH || t === TILE.SPRING) {
          this.torches.push({ tx: x, ty: y, kind: t === TILE.SPRING ? 'spring' : 'torch' });
        }
        if (t !== TILE.DEEP_WATER && t !== TILE.WATER) {
          land++;
        }
      }
    }
    this.totalLandTiles = Math.max(1, land);
  }

  createInitialEnemies() {
    let nextId = 1;
    const spawn = (type, tx, ty) => {
      const def = ENEMY_TYPES[type];
      return {
        id: nextId++,
        type,
        name: def.name,
        x: (tx + 0.5) * TILE_SIZE,
        y: (ty + 0.5) * TILE_SIZE,
        homeX: (tx + 0.5) * TILE_SIZE,
        homeY: (ty + 0.5) * TILE_SIZE,
        hp: def.hp,
        maxHp: def.hp,
        atk: def.atk,
        speed: def.speed,
        exp: def.exp,
        coins: def.coins,
        aggro: def.aggro,
        radius: def.radius,
        isBoss: Boolean(def.isBoss),
        vx: 0,
        vy: 0,
        knockVx: 0,
        knockVy: 0,
        hitFlash: 0,
        attackCooldown: 0.8 + Math.random() * 0.6,
        wanderTimer: Math.random() * 2,
        wanderX: 0,
        wanderY: 0,
        alive: true,
        // Boss 專用狀態
        phase: 1,
        bossTimer: 2.2,
        slamWarning: 0,
        slamWarningMax: 1.05,
        dashTimer: 0,
        dashDirX: 0,
        dashDirY: 0,
        summoned: false,
      };
    };

    return [
      // 南側營地周邊（熱身，與出生點保持安全距離）
      spawn('slime', 15, 34),
      spawn('slime', 27, 29),
      spawn('slime', 19, 26),
      spawn('slime', 25, 26),
      // 西側迷霧森林
      spawn('slime', 9, 34),
      spawn('slime', 6, 32),
      spawn('bat', 5, 31),
      spawn('bat', 9, 25),
      spawn('slime', 6, 23),
      spawn('skeleton', 7, 20),
      // 東側珊瑚破船遺跡
      spawn('bat', 35, 32),
      spawn('skeleton', 38, 33),
      spawn('skeleton', 36, 27),
      spawn('bat', 38, 24),
      spawn('skeleton', 36, 22),
      // 外環石柱聖域
      spawn('skeleton', 18, 17),
      spawn('bat', 24, 15),
      spawn('golem', 28, 15),
      // 西側星紋秘寶室
      spawn('golem', 7, 9),
      // 最北端古神祭壇 Boss
      spawn('boss', 22, 5),
    ];
  }

  inBounds(tx, ty) {
    return tx >= 0 && ty >= 0 && tx < this.width && ty < this.height;
  }

  getTile(tx, ty) {
    if (!this.inBounds(tx, ty)) return TILE.DEEP_WATER;
    return this.tiles[ty][tx];
  }

  isSolidTile(tx, ty) {
    const t = this.getTile(tx, ty);
    if (SOLID_TILES.has(t)) return true;
    // 未開啟與已開啟的寶箱、石碑、NPC 佔據小範圍碰撞
    if (this.chests.some((c) => c.tx === tx && c.ty === ty)) return true;
    if (this.tablets.some((tb) => tb.tx === tx && tb.ty === ty)) return true;
    if (this.npcs.some((n) => n.tx === tx && n.ty === ty)) return true;
    return false;
  }

  isWalkablePoint(x, y, radius = 5) {
    const left = Math.floor((x - radius) / TILE_SIZE);
    const right = Math.floor((x + radius) / TILE_SIZE);
    const top = Math.floor((y - radius) / TILE_SIZE);
    const bottom = Math.floor((y + radius) / TILE_SIZE);
    for (let ty = top; ty <= bottom; ty++) {
      for (let tx = left; tx <= right; tx++) {
        if (this.isSolidTile(tx, ty)) return false;
      }
    }
    return true;
  }

  getZoneAt(x, y) {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    // 優先判斷較小特殊區
    for (let i = ZONES.length - 1; i >= 0; i--) {
      const z = ZONES[i];
      if (tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2) return z;
    }
    return ZONES[0];
  }

  openDoorAt(tx, ty) {
    const door = this.doors.find((d) => d.tx === tx && d.ty === ty);
    if (!door) return null;
    if (this.tiles[ty][tx] === TILE.OPEN_DOOR) return null;
    this.tiles[ty][tx] = TILE.OPEN_DOOR;
    return door;
  }

  findInteractable(tx, ty) {
    const chest = this.chests.find((c) => c.tx === tx && c.ty === ty && !c.opened);
    if (chest) return { kind: 'chest', target: chest };

    const door = this.doors.find(
      (d) => d.tx === tx && d.ty === ty && this.getTile(tx, ty) === TILE.DOOR
    );
    if (door) return { kind: 'door', target: door };

    const npc = this.npcs.find((n) => n.tx === tx && n.ty === ty);
    if (npc) return { kind: 'npc', target: npc };

    const tablet = this.tablets.find((tb) => tb.tx === tx && tb.ty === ty);
    if (tablet) return { kind: 'tablet', target: tablet };

    if (this.getTile(tx, ty) === TILE.SPRING) return { kind: 'spring', target: { tx, ty } };

    return null;
  }

  updateFog(playerX, playerY) {
    // 將上一幀即時視野降為已記憶
    for (let i = 0; i < this.fog.length; i++) {
      if (this.fog[i] === 2) this.fog[i] = 1;
    }

    const ptx = playerX / TILE_SIZE;
    const pty = playerY / TILE_SIZE;
    const r = Math.ceil(VISION_RADIUS);
    const rSq = VISION_RADIUS * VISION_RADIUS;

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > rSq) continue;
        const tx = Math.floor(ptx + dx);
        const ty = Math.floor(pty + dy);
        if (!this.inBounds(tx, ty)) continue;
        this.fog[ty * this.width + tx] = 2;
      }
    }

    let explored = 0;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.fog[y * this.width + x] > 0) {
          const t = this.tiles[y][x];
          if (t !== TILE.DEEP_WATER && t !== TILE.WATER) {
            explored++;
          }
        }
      }
    }
    this.exploredCount = explored;
  }

  getExplorePercent() {
    return Math.min(100, Math.round((this.exploredCount / this.totalLandTiles) * 100));
  }

  serialize() {
    let fogBits = '';
    for (let i = 0; i < this.fog.length; i++) {
      fogBits += this.fog[i] > 0 ? '1' : '0';
    }
    return {
      fog: fogBits,
      openedChests: this.chests.filter((c) => c.opened).map((c) => c.id),
      openDoors: this.doors
        .filter((d) => this.getTile(d.tx, d.ty) === TILE.OPEN_DOOR)
        .map((d) => d.id),
      npcStates: this.npcs.map((n) => ({
        id: n.id,
        talked: Boolean(n.talked),
        giftGiven: Boolean(n.giftGiven),
      })),
    };
  }

  deserialize(data) {
    if (!data) return;
    if (typeof data.fog === 'string' && data.fog.length === this.fog.length) {
      for (let i = 0; i < this.fog.length; i++) {
        this.fog[i] = data.fog[i] === '1' ? 1 : 0;
      }
    }
    if (Array.isArray(data.openedChests)) {
      const set = new Set(data.openedChests);
      this.chests.forEach((c) => {
        c.opened = set.has(c.id);
      });
    }
    if (Array.isArray(data.openDoors)) {
      const set = new Set(data.openDoors);
      this.doors.forEach((d) => {
        if (set.has(d.id)) this.tiles[d.ty][d.tx] = TILE.OPEN_DOOR;
      });
    }
    if (Array.isArray(data.npcStates)) {
      for (const st of data.npcStates) {
        const npc = this.npcs.find((n) => n.id === st.id);
        if (npc) {
          npc.talked = Boolean(st.talked);
          npc.giftGiven = Boolean(st.giftGiven);
        }
      }
    }
  }

  render(ctx, camX, camY, viewW, viewH, time, ignoreFog = false) {
    const startX = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endX = Math.min(this.width - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
    const startY = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endY = Math.min(this.height - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const fogVal = ignoreFog ? 2 : this.fog[ty * this.width + tx];
        const sx = Math.round(tx * TILE_SIZE - camX);
        const sy = Math.round(ty * TILE_SIZE - camY);
        if (fogVal === 0) {
          ctx.fillStyle = COLORS.fogUnexplored;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          continue;
        }
        drawTile(ctx, this.tiles[ty][tx], tx, ty, sx, sy, time);
      }
    }

    // 繪製寶箱、石碑、NPC（僅在已探索區域）
    for (const c of this.chests) {
      if (!ignoreFog && this.fog[c.ty * this.width + c.tx] === 0) continue;
      drawChest(ctx, Math.round(c.tx * TILE_SIZE - camX), Math.round(c.ty * TILE_SIZE - camY), c.opened, time);
    }
    for (const tb of this.tablets) {
      if (!ignoreFog && this.fog[tb.ty * this.width + tb.tx] === 0) continue;
      drawTablet(ctx, Math.round(tb.tx * TILE_SIZE - camX), Math.round(tb.ty * TILE_SIZE - camY), time);
    }
    for (const n of this.npcs) {
      if (!ignoreFog && this.fog[n.ty * this.width + n.tx] === 0) continue;
      drawNpc(ctx, Math.round(n.tx * TILE_SIZE - camX), Math.round(n.ty * TILE_SIZE - camY), n.variant, time);
    }
  }

  renderLightingAndFog(ctx, camX, camY, viewW, viewH, time) {
    const startX = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endX = Math.min(this.width - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
    const startY = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endY = Math.min(this.height - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

    // 已記憶但離開視野的格子覆蓋柔和暗霧
    ctx.fillStyle = COLORS.fogDim;
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const fogVal = this.fog[ty * this.width + tx];
        if (fogVal === 1) {
          ctx.fillRect(
            Math.round(tx * TILE_SIZE - camX),
            Math.round(ty * TILE_SIZE - camY),
            TILE_SIZE,
            TILE_SIZE
          );
        }
      }
    }

    // 火把與聖泉暖光暈
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const lt of this.torches) {
      if (this.fog[lt.ty * this.width + lt.tx] !== 2) continue;
      const sx = lt.tx * TILE_SIZE + 8 - camX;
      const sy = lt.ty * TILE_SIZE + 6 - camY;
      if (sx < -40 || sy < -40 || sx > viewW + 40 || sy > viewH + 40) continue;
      const flicker = Math.sin(time * 9 + lt.tx * 2.1 + lt.ty) * 3;
      const rad = (lt.kind === 'spring' ? 30 : 26) + flicker;
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
      if (lt.kind === 'spring') {
        grad.addColorStop(0, 'rgba(92, 240, 224, 0.3)');
        grad.addColorStop(1, 'rgba(92, 240, 224, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 188, 92, 0.3)');
        grad.addColorStop(1, 'rgba(255, 140, 48, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderMinimap(miniCtx, player, time) {
    const mw = miniCtx.canvas.width;
    const mh = miniCtx.canvas.height;
    const scaleX = mw / this.width;
    const scaleY = mh / this.height;

    miniCtx.fillStyle = COLORS.minimapUnexplored;
    miniCtx.fillRect(0, 0, mw, mh);

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const f = this.fog[y * this.width + x];
        if (f === 0) continue;
        const t = this.tiles[y][x];
        if (t === TILE.DEEP_WATER || t === TILE.WATER) miniCtx.fillStyle = '#1f5e73';
        else if (t === TILE.FOREST) miniCtx.fillStyle = '#25522d';
        else if (t === TILE.WALL || t === TILE.PILLAR) miniCtx.fillStyle = '#5c645a';
        else if (t === TILE.DOOR) miniCtx.fillStyle = '#f0a23b';
        else if (t === TILE.SPRING) miniCtx.fillStyle = '#5ef2e6';
        else if (t === TILE.ALTAR) miniCtx.fillStyle = '#9c4e57';
        else if (t === TILE.SAND) miniCtx.fillStyle = '#c9b37e';
        else if (t === TILE.FLOOR || t === TILE.OPEN_DOOR) miniCtx.fillStyle = '#9ca18f';
        else if (t === TILE.PATH || t === TILE.BRIDGE) miniCtx.fillStyle = '#b4905c';
        else miniCtx.fillStyle = '#539952';

        miniCtx.fillRect(
          Math.floor(x * scaleX),
          Math.floor(y * scaleY),
          Math.ceil(scaleX),
          Math.ceil(scaleY)
        );
      }
    }

    // 未開寶箱標記（金色）
    miniCtx.fillStyle = '#f7d55b';
    for (const c of this.chests) {
      if (c.opened) continue;
      if (this.fog[c.ty * this.width + c.tx] === 0) continue;
      miniCtx.fillRect(Math.floor(c.tx * scaleX), Math.floor(c.ty * scaleY), 2, 2);
    }

    // 玩家閃爍紅白點
    const blink = Math.floor(time * 5) % 2 === 0;
    miniCtx.fillStyle = blink ? '#ffffff' : '#ff5f63';
    miniCtx.fillRect(
      Math.floor((player.x / TILE_SIZE) * scaleX) - 1,
      Math.floor((player.y / TILE_SIZE) * scaleY) - 1,
      3,
      3
    );
  }
}
