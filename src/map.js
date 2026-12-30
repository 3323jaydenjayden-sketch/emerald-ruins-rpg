// 擴充版 56×56 荒島遺跡地圖、戰爭迷霧、新區域生態與互動全螢幕世界地圖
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
    // 深海與沿岸淺水
    this._fill(0, 0, this.width - 1, this.height - 1, TILE.DEEP_WATER);
    this._fill(1, 1, this.width - 2, this.height - 2, TILE.WATER);

    // 主島沙灘與基礎草地
    this._fill(2, 2, 53, 53, TILE.SAND);
    this._fill(3, 21, 52, 50, TILE.GRASS);

    // ── 南側：低語海灘營地 (x: 19..37, y: 42..52) ──
    this._fill(18, 49, 38, 52, TILE.SAND);
    this._fill(22, 47, 34, 49, TILE.SAND);
    this._fill(20, 41, 36, 46, TILE.GRASS);

    // 營地花草點綴
    for (let i = 0; i < 22; i++) {
      const fx = 19 + ((i * 7) % 17);
      const fy = 33 + ((i * 5) % 13);
      if (this.getTile(fx, fy) === TILE.GRASS) this.tiles[fy][fx] = TILE.FLOWER;
    }

    // 中央主幹道（十字路口）
    this._fill(27, 26, 29, 48, TILE.PATH); // 南北大道
    this._fill(10, 43, 45, 44, TILE.PATH); // 東西橫路
    this._fill(26, 46, 30, 48, TILE.PATH); // 營地廣場
    this.tiles[46][26] = TILE.TORCH;
    this.tiles[46][30] = TILE.TORCH;
    this.tiles[42][26] = TILE.TORCH;
    this.tiles[42][30] = TILE.TORCH;

    // ── 西南：翠湖木棧道 (x: 3..18, y: 41..51) ──
    this._fill(3, 41, 18, 51, TILE.WATER);
    this._fill(4, 42, 17, 50, TILE.WATER);
    // 湖岸沙地
    this._fill(2, 41, 2, 51, TILE.SAND);
    this._fill(18, 41, 18, 51, TILE.SAND);
    // 湖心小島（藏有補給寶箱）
    this._fill(6, 45, 11, 49, TILE.SAND);
    this._fill(7, 46, 10, 48, TILE.GRASS);
    this.tiles[47][8] = TILE.FLOWER;
    // 木棧道連接東岸營地 → 湖心小島 → 西岸森林小徑
    this._fill(12, 43, 19, 44, TILE.WOOD_DECK);
    this._fill(12, 43, 13, 47, TILE.WOOD_DECK);
    this._fill(10, 46, 13, 47, TILE.WOOD_DECK);
    this._fill(8, 40, 9, 46, TILE.WOOD_DECK); // 往北通往西側迷霧森林的捷徑棧橋！
    this.tiles[45][11] = TILE.TORCH;
    this.tiles[42][14] = TILE.TORCH;

    // ── 西側：迷霧翡翠林 (x: 2..17, y: 21..40) ──
    this._fill(2, 20, 17, 40, TILE.FOREST);
    // 從營地西橫路與翠湖棧橋進入森林
    this._fill(8, 39, 10, 40, TILE.PATH);
    this._fill(12, 37, 18, 38, TILE.PATH);
    // 林間空地 1（入口與石碑）
    this._fill(8, 33, 15, 39, TILE.GRASS);
    this.tiles[35][10] = TILE.MUSHROOM;
    this.tiles[37][14] = TILE.FLOWER;
    this.tiles[34][13] = TILE.MUSHROOM;
    // 林間西側空地 2（古鐵短劍寶箱）
    this._fill(4, 32, 7, 37, TILE.GRASS);
    this._fill(5, 35, 8, 36, TILE.PATH);
    this.tiles[33][5] = TILE.FLOWER;
    this.tiles[36][4] = TILE.MUSHROOM;
    // 往北通道與林間北谷（第 1 把鑰匙）
    this._fill(9, 26, 11, 33, TILE.PATH);
    this._fill(4, 21, 14, 28, TILE.GRASS);
    this.tiles[24][9] = TILE.FOREST; // 中央古樹
    this.tiles[24][10] = TILE.FOREST;
    this.tiles[22][5] = TILE.MUSHROOM;
    this.tiles[26][13] = TILE.MUSHROOM;
    this.tiles[23][13] = TILE.FLOWER;
    this.tiles[27][5] = TILE.FLOWER;
    this.tiles[28][11] = TILE.TORCH;

    // 西林與中央營地之間的自然樹籬（確保只有主路與棧橋進出）
    this._fill(17, 27, 18, 36, TILE.FOREST);
    this._fill(17, 39, 18, 41, TILE.FOREST);
    this._fill(17, 37, 19, 38, TILE.PATH); // 連通營地橫路

    // ── 東側：珊瑚破船遺跡 (x: 39..52, y: 20..40) ──
    // 南營地與東遺跡之間的水道（木橋跨越）
    this._fill(37, 27, 38, 40, TILE.WATER);
    this._fill(37, 34, 38, 35, TILE.BRIDGE);
    this._fill(35, 34, 40, 35, TILE.PATH);
    // 東岸沙灘與石板遺跡
    this._fill(39, 20, 52, 40, TILE.SAND);
    this._fill(40, 21, 50, 38, TILE.FLOOR);
    // 破船木甲板區（視覺亮點！）
    this._fill(46, 31, 51, 37, TILE.WOOD_DECK);
    this.tiles[31][46] = TILE.SAND;
    this.tiles[37][46] = TILE.SAND;
    // 遺跡矮牆與石柱
    this._fill(42, 30, 45, 30, TILE.WALL);
    this._fill(41, 26, 44, 26, TILE.WALL);
    this.tiles[28][48] = TILE.PILLAR;
    this.tiles[23][42] = TILE.PILLAR;
    this.tiles[33][40] = TILE.TORCH;
    this.tiles[22][49] = TILE.TORCH;
    this.tiles[36][51] = TILE.WATER;
    this.tiles[35][51] = TILE.WATER;

    // ── 東南：幽影水晶礦坑 (x: 39..52, y: 42..52) ──
    this._fill(38, 41, 53, 53, TILE.DARK_WALL);
    this._fill(40, 42, 51, 51, TILE.DARK_FLOOR);
    // 礦坑入口（連接營地東橫路 y=43..44）
    this._fill(37, 43, 40, 44, TILE.DARK_FLOOR);
    this._fill(36, 43, 37, 44, TILE.PATH);
    // 礦坑水晶簇與岩柱
    this.tiles[43][43] = TILE.CRYSTAL;
    this.tiles[48][43] = TILE.CRYSTAL;
    this.tiles[43][49] = TILE.CRYSTAL;
    this.tiles[49][48] = TILE.CRYSTAL;
    this.tiles[46][46] = TILE.TORCH;
    this.tiles[45][41] = TILE.DARK_WALL;
    this.tiles[46][41] = TILE.DARK_WALL;
    this.tiles[47][47] = TILE.DARK_WALL;
    this.tiles[48][47] = TILE.DARK_WALL;

    // ── 中央北側隔牆（y=20..26）防止繞牆偷渡 ──
    this._fill(1, 19, 15, 19, TILE.WALL);
    this._fill(40, 19, 54, 19, TILE.WALL);
    this._fill(15, 26, 40, 26, TILE.WALL);
    this.tiles[26][28] = TILE.DOOR;
    this.doors.push({ id: 'outer_gate', tx: 28, ty: 26, name: '外環遺跡大門' });
    this.tiles[27][26] = TILE.TORCH;
    this.tiles[27][30] = TILE.TORCH;

    // ── 外環石柱聖域 (x: 15..40, y: 12..26) ──
    this._fill(15, 12, 40, 25, TILE.FLOOR);
    this._border(15, 12, 40, 26, TILE.WALL);
    this.tiles[26][28] = TILE.DOOR; // 保留南門

    // 宏偉雙排石柱與中央生命聖泉
    this.tiles[16][21] = TILE.PILLAR;
    this.tiles[21][21] = TILE.PILLAR;
    this.tiles[16][35] = TILE.PILLAR;
    this.tiles[21][35] = TILE.PILLAR;
    this.tiles[19][28] = TILE.SPRING;
    this.tiles[13][25] = TILE.TORCH;
    this.tiles[13][31] = TILE.TORCH;
    this.tiles[23][18] = TILE.TORCH;
    this.tiles[23][37] = TILE.TORCH;

    // 聖域東側矮牆密室（守護鑰匙 3）
    this._fill(33, 14, 33, 18, TILE.WALL);
    this.tiles[15][33] = TILE.FLOOR;
    this.tiles[19][33] = TILE.FLOOR;

    // ── 西北：星紋秘寶室 (x: 3..14, y: 4..18) ──
    this._fill(2, 3, 15, 19, TILE.WALL);
    this._fill(3, 4, 14, 18, TILE.FLOOR);
    this.tiles[16][15] = TILE.DOOR;
    this.doors.push({ id: 'vault_door', tx: 15, ty: 16, name: '星紋秘寶室大門' });
    this.tiles[5][4] = TILE.TORCH;
    this.tiles[5][13] = TILE.TORCH;
    this.tiles[17][4] = TILE.TORCH;
    this.tiles[17][13] = TILE.TORCH;
    this.tiles[10][6] = TILE.PILLAR;
    this.tiles[10][11] = TILE.PILLAR;
    this.tiles[7][8] = TILE.CRYSTAL;
    this.tiles[7][9] = TILE.CRYSTAL;

    // ── 最北端：古神祭壇 (Boss 區, x: 18..38, y: 2..11) ──
    this._fill(17, 1, 39, 12, TILE.WALL);
    this._fill(18, 2, 38, 11, TILE.FLOOR);
    this.tiles[12][28] = TILE.DOOR;
    this.doors.push({ id: 'boss_door', tx: 28, ty: 12, name: '古神祭壇封印門' });
    this._fill(24, 3, 32, 8, TILE.ALTAR);
    this.tiles[4][20] = TILE.PILLAR;
    this.tiles[4][36] = TILE.PILLAR;
    this.tiles[9][20] = TILE.PILLAR;
    this.tiles[9][36] = TILE.PILLAR;
    this.tiles[3][19] = TILE.TORCH;
    this.tiles[3][37] = TILE.TORCH;
    this.tiles[10][19] = TILE.TORCH;
    this.tiles[10][37] = TILE.TORCH;
  }

  _placeObjects() {
    this.chests = [
      // 低語海灘營地
      {
        id: 'camp_starter',
        tx: 32,
        ty: 47,
        opened: false,
        rewards: { potions: 1, coins: 25 },
        label: '補血藥水 x1 與 25 金幣',
      },
      // 翠湖木棧道（湖心小島）
      {
        id: 'lake_treasure',
        tx: 9,
        ty: 47,
        opened: false,
        rewards: { potions: 2, coins: 45 },
        label: '補血藥水 x2 與 45 金幣',
      },
      // 迷霧翡翠林
      {
        id: 'forest_sword',
        tx: 5,
        ty: 33,
        opened: false,
        rewards: { weaponIndex: 1, coins: 20 },
        label: '古鐵短劍 (ATK+4) 與 20 金幣',
      },
      {
        id: 'forest_key',
        tx: 6,
        ty: 22,
        opened: false,
        rewards: { keys: 1, coins: 30 },
        label: '古紋鑰匙 x1 與 30 金幣',
      },
      {
        id: 'forest_pot',
        tx: 13,
        ty: 22,
        opened: false,
        rewards: { potions: 1, coins: 15 },
        label: '補血藥水 x1 與 15 金幣',
      },
      // 珊瑚破船遺跡
      {
        id: 'coast_sword',
        tx: 49,
        ty: 33,
        opened: false,
        rewards: { weaponIndex: 2, coins: 25 },
        label: '精鋼寬劍 (ATK+7) 與 25 金幣',
      },
      {
        id: 'coast_key',
        tx: 47,
        ty: 22,
        opened: false,
        rewards: { keys: 1, coins: 40 },
        label: '古紋鑰匙 x1 與 40 金幣',
      },
      {
        id: 'coast_pot',
        tx: 41,
        ty: 23,
        opened: false,
        rewards: { potions: 1, coins: 20 },
        label: '補血藥水 x1 與 20 金幣',
      },
      // 幽影水晶礦坑（新區域！）
      {
        id: 'cavern_flame',
        tx: 49,
        ty: 45,
        opened: false,
        rewards: { weaponIndex: 3, coins: 55 },
        label: '赤焰長刀 (ATK+10) 與 55 金幣',
      },
      {
        id: 'cavern_pot',
        tx: 42,
        ty: 50,
        opened: false,
        rewards: { potions: 2, coins: 30 },
        label: '補血藥水 x2 與 30 金幣',
      },
      // 外環石柱聖域
      {
        id: 'outer_key',
        tx: 37,
        ty: 15,
        opened: false,
        rewards: { keys: 1, coins: 45 },
        label: '古紋鑰匙 x1 與 45 金幣',
      },
      {
        id: 'outer_pot',
        tx: 37,
        ty: 23,
        opened: false,
        rewards: { potions: 1, coins: 25 },
        label: '補血藥水 x1 與 25 金幣',
      },
      // 星紋秘寶室
      {
        id: 'vault_mythril',
        tx: 8,
        ty: 5,
        opened: false,
        rewards: { weaponIndex: 4, coins: 80 },
        label: '秘銀聖劍 (ATK+13) 與 80 金幣',
      },
      {
        id: 'vault_pots',
        tx: 12,
        ty: 6,
        opened: false,
        rewards: { potions: 2, coins: 50 },
        label: '補血藥水 x2 與 50 金幣',
      },
      // 古神祭壇北側傳說寶箱（Boss 身後）
      {
        id: 'boss_dragonblade',
        tx: 28,
        ty: 3,
        opened: false,
        rewards: { weaponIndex: 5, coins: 120 },
        label: '翡翠龍牙劍 (ATK+17) 與 120 金幣',
      },
    ];

    this.tablets = [
      {
        id: 'tablet_forest',
        tx: 12,
        ty: 35,
        speaker: '青苔石碑',
        lines: [
          '「迷霧遮蔽了北方的古神祭壇，唯有三枚古紋鑰匙能解開封印。」',
          '「西林深處藏有一枚鑰匙，古鐵短劍靜臥於林間西南側。」',
        ],
      },
      {
        id: 'tablet_lake',
        tx: 7,
        ty: 47,
        speaker: '湖畔石碑',
        lines: [
          '「翠湖木棧道通往北方的迷霧翡翠林，旅人在此能避開不少魔物。」',
          '「點擊右上角小地圖，即可展開全島探索地圖查看已揭露區域。」',
        ],
      },
      {
        id: 'tablet_coast',
        tx: 43,
        ty: 36,
        speaker: '潮蝕石碑',
        lines: [
          '「破船甲板上遺留著精鋼寬劍，枯骨守衛則守護著第二枚古紋鑰匙。」',
          '「若想變得更強，也能往南探訪散發藍光的『幽影水晶礦坑』。」',
        ],
      },
      {
        id: 'tablet_cavern',
        tx: 44,
        ty: 45,
        speaker: '水晶石碑',
        lines: [
          '「礦坑深處封存著『赤焰長刀』，其烈火刃鋒足以斬裂石衛的護甲。」',
          '「小心守護礦脈的石紋衛兵，先引誘並側移閃避再揮劍反擊！」',
        ],
      },
      {
        id: 'tablet_outer',
        tx: 24,
        ty: 21,
        speaker: '太陽石碑',
        lines: [
          '「中央的『生命聖泉』能完全治癒傷勢，靠近按 A 即可汲飲。」',
          '「東側守護著最後鑰匙；西側秘寶室則封存著傳說的『秘銀聖劍』。」',
        ],
      },
      {
        id: 'tablet_vault',
        tx: 8,
        ty: 14,
        speaker: '星紋石碑',
        lines: [
          '「翡翠巨像震地前會浮現光環警示，善用石柱與側移閃避衝擊。」',
          '「祭壇最北端還封存著『翡翠龍牙劍』，擊敗巨像後別忘了去領取！」',
        ],
      },
    ];

    this.npcs = [
      {
        id: 'elder',
        tx: 28,
        ty: 45,
        variant: 'elder',
        speaker: '守島長老',
        talked: false,
        lines: [
          '年輕的探險家，你終於醒來了！這座失落之島已被迷霧籠罩百年。',
          '往西有翠湖與「迷霧翡翠林」，往東有「珊瑚破船遺跡」與「幽影水晶礦坑」。',
          '集齊古紋鑰匙開啟北方聖域吧。對了，點一下右上角小地圖可以展開全島地圖喔！',
        ],
      },
      {
        id: 'explorer',
        tx: 41,
        ty: 33,
        variant: 'explorer',
        speaker: '流浪探險家',
        talked: false,
        giftGiven: false,
        lines: [
          '哇，居然還有人能橫渡木橋來到東岸！',
          '東邊破船甲板上有精鋼寬劍，南邊礦坑裡甚至藏著赤焰長刀！',
          '這瓶補血藥水送你防身，危急時按 B 鍵（或 E 鍵）就能喝下回復！',
        ],
        repeatLines: [
          '別忘了秘寶室在聖域西側，拿到秘銀聖劍後挑戰巨像會輕鬆很多！',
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
        if (t === TILE.TORCH) this.torches.push({ tx: x, ty: y, kind: 'torch' });
        else if (t === TILE.SPRING) this.torches.push({ tx: x, ty: y, kind: 'spring' });
        else if (t === TILE.CRYSTAL) this.torches.push({ tx: x, ty: y, kind: 'crystal' });
        if (t !== TILE.DEEP_WATER && t !== TILE.WATER) land++;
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
      // 低語海灘周邊（安全距離熱身）
      spawn('slime', 21, 43),
      spawn('slime', 33, 42),
      spawn('slime', 24, 34),
      spawn('slime', 32, 34),
      spawn('slime', 28, 30),
      // 迷霧翡翠林
      spawn('slime', 11, 37),
      spawn('slime', 6, 35),
      spawn('bat', 10, 31),
      spawn('bat', 11, 25),
      spawn('slime', 5, 25),
      spawn('skeleton', 8, 22),
      // 珊瑚破船遺跡
      spawn('bat', 42, 33),
      spawn('skeleton', 48, 35),
      spawn('skeleton', 44, 28),
      spawn('bat', 49, 25),
      spawn('skeleton', 45, 23),
      // 幽影水晶礦坑（高風險高報酬）
      spawn('bat', 42, 46),
      spawn('skeleton', 45, 48),
      spawn('golem', 49, 47),
      // 外環石柱聖域
      spawn('skeleton', 23, 18),
      spawn('bat', 31, 17),
      spawn('golem', 36, 17),
      // 西北星紋秘寶室
      spawn('golem', 8, 10),
      // 古神祭壇 Boss
      spawn('boss', 28, 6),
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
    for (let i = ZONES.length - 1; i >= 0; i--) {
      const z = ZONES[i];
      if (tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2) return z;
    }
    return ZONES[0];
  }

  getChestStats() {
    const opened = this.chests.filter((c) => c.opened).length;
    return { opened, total: this.chests.length };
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
          if (t !== TILE.DEEP_WATER && t !== TILE.WATER) explored++;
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

  _tileMapColor(t) {
    if (t === TILE.DEEP_WATER) return '#154457';
    if (t === TILE.WATER) return '#226d87';
    if (t === TILE.FOREST) return '#24522e';
    if (t === TILE.WALL || t === TILE.PILLAR) return '#666e63';
    if (t === TILE.DARK_WALL) return '#3a394c';
    if (t === TILE.DARK_FLOOR) return '#4b4d5e';
    if (t === TILE.CRYSTAL) return '#6ef0ff';
    if (t === TILE.DOOR) return '#f0a23b';
    if (t === TILE.SPRING) return '#5ef2e6';
    if (t === TILE.ALTAR) return '#a84f5c';
    if (t === TILE.SAND) return '#cfba84';
    if (t === TILE.FLOOR || t === TILE.OPEN_DOOR) return '#9fa493';
    if (t === TILE.WOOD_DECK || t === TILE.BRIDGE) return '#9c6e3f';
    if (t === TILE.PATH) return '#b99661';
    if (t === TILE.MUSHROOM) return '#468a5c';
    return '#539c52';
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

    ctx.fillStyle = COLORS.fogDim;
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        if (this.fog[ty * this.width + tx] === 1) {
          ctx.fillRect(
            Math.round(tx * TILE_SIZE - camX),
            Math.round(ty * TILE_SIZE - camY),
            TILE_SIZE,
            TILE_SIZE
          );
        }
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const lt of this.torches) {
      if (this.fog[lt.ty * this.width + lt.tx] !== 2) continue;
      const sx = lt.tx * TILE_SIZE + 8 - camX;
      const sy = lt.ty * TILE_SIZE + 6 - camY;
      if (sx < -44 || sy < -44 || sx > viewW + 44 || sy > viewH + 44) continue;
      const flicker = Math.sin(time * 8 + lt.tx * 2.1 + lt.ty) * 3;
      const rad = (lt.kind === 'spring' ? 32 : lt.kind === 'crystal' ? 28 : 26) + flicker;
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
      if (lt.kind === 'spring') {
        grad.addColorStop(0, 'rgba(92, 240, 224, 0.34)');
        grad.addColorStop(1, 'rgba(92, 240, 224, 0)');
      } else if (lt.kind === 'crystal') {
        grad.addColorStop(0, 'rgba(110, 228, 255, 0.34)');
        grad.addColorStop(1, 'rgba(110, 140, 255, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 188, 92, 0.32)');
        grad.addColorStop(1, 'rgba(255, 130, 40, 0)');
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
        if (this.fog[y * this.width + x] === 0) continue;
        miniCtx.fillStyle = this._tileMapColor(this.tiles[y][x]);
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
      if (c.opened || this.fog[c.ty * this.width + c.tx] === 0) continue;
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

  renderWorldMap(worldCtx, player, time, bossAlive) {
    const mw = worldCtx.canvas.width;
    const mh = worldCtx.canvas.height;
    const cellW = mw / this.width;
    const cellH = mh / this.height;

    worldCtx.fillStyle = '#091411';
    worldCtx.fillRect(0, 0, mw, mh);

    // 繪製已探索地形（未探索保留柔和暗網格方便判斷島嶼邊界）
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const f = this.fog[y * this.width + x];
        if (f === 0) {
          if ((x + y) % 2 === 0) {
            worldCtx.fillStyle = '#0f1e19';
            worldCtx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
          }
          continue;
        }
        worldCtx.fillStyle = this._tileMapColor(this.tiles[y][x]);
        worldCtx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
        if (f === 1) {
          worldCtx.fillStyle = 'rgba(8, 16, 13, 0.24)';
          worldCtx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    }

    // 上鎖大門標記（橘紅方框）
    for (const d of this.doors) {
      if (this.getTile(d.tx, d.ty) !== TILE.DOOR) continue;
      if (this.fog[d.ty * this.width + d.tx] === 0) continue;
      const cx = (d.tx + 0.5) * cellW;
      const cy = (d.ty + 0.5) * cellH;
      worldCtx.fillStyle = '#ff9d3b';
      worldCtx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
      worldCtx.strokeStyle = '#fff5c8';
      worldCtx.lineWidth = 1;
      worldCtx.strokeRect(cx - 3.5, cy - 3.5, 7, 7);
    }

    // 生命聖泉（青色鑽點）
    for (const lt of this.torches) {
      if (lt.kind !== 'spring') continue;
      if (this.fog[lt.ty * this.width + lt.tx] === 0) continue;
      const cx = (lt.tx + 0.5) * cellW;
      const cy = (lt.ty + 0.5) * cellH;
      worldCtx.fillStyle = '#5ef7ec';
      worldCtx.beginPath();
      worldCtx.arc(cx, cy, 4, 0, Math.PI * 2);
      worldCtx.fill();
    }

    // NPC（藍點）與石碑（翡翠點）
    for (const n of this.npcs) {
      if (this.fog[n.ty * this.width + n.tx] === 0) continue;
      worldCtx.fillStyle = '#5cc4ff';
      worldCtx.beginPath();
      worldCtx.arc((n.tx + 0.5) * cellW, (n.ty + 0.5) * cellH, 3.2, 0, Math.PI * 2);
      worldCtx.fill();
    }
    for (const tb of this.tablets) {
      if (this.fog[tb.ty * this.width + tb.tx] === 0) continue;
      worldCtx.fillStyle = '#6cf5c2';
      worldCtx.fillRect((tb.tx + 0.5) * cellW - 2, (tb.ty + 0.5) * cellH - 2, 4, 4);
    }

    // 未開啟寶箱（閃爍金色菱形）
    for (const c of this.chests) {
      if (c.opened || this.fog[c.ty * this.width + c.tx] === 0) continue;
      const cx = (c.tx + 0.5) * cellW;
      const cy = (c.ty + 0.5) * cellH;
      worldCtx.fillStyle = '#ffe059';
      worldCtx.fillRect(cx - 2.6, cy - 2.6, 5.2, 5.2);
      worldCtx.strokeStyle = '#33240a';
      worldCtx.lineWidth = 1;
      worldCtx.strokeRect(cx - 2.6, cy - 2.6, 5.2, 5.2);
    }

    // 古神祭壇 Boss 標記（即使尚未完全揭露也淡顯位置提示方向）
    if (bossAlive) {
      const bx = 28.5 * cellW;
      const by = 6.5 * cellH;
      const pulse = 4.5 + Math.sin(time * 5) * 1.2;
      worldCtx.strokeStyle = 'rgba(255, 92, 92, 0.9)';
      worldCtx.lineWidth = 1.5;
      worldCtx.beginPath();
      worldCtx.arc(bx, by, pulse, 0, Math.PI * 2);
      worldCtx.stroke();
      worldCtx.fillStyle = '#ff5252';
      worldCtx.beginPath();
      worldCtx.arc(bx, by, 2.5, 0, Math.PI * 2);
      worldCtx.fill();
    }

    // 已探索區域名稱標籤
    worldCtx.font = 'bold 10px "Noto Sans TC", sans-serif';
    worldCtx.textAlign = 'center';
    worldCtx.textBaseline = 'middle';
    for (const z of ZONES) {
      let seen = false;
      for (let y = z.y1; y <= z.y2 && !seen; y += 2) {
        for (let x = z.x1; x <= z.x2; x += 2) {
          if (this.inBounds(x, y) && this.fog[y * this.width + x] > 0) {
            seen = true;
            break;
          }
        }
      }
      if (!seen) continue;
      const lx = z.labelX * cellW;
      const ly = z.labelY * cellH;
      worldCtx.fillStyle = 'rgba(8, 16, 13, 0.78)';
      worldCtx.fillText(z.name, lx + 1, ly + 1);
      worldCtx.fillStyle = '#fff5cf';
      worldCtx.fillText(z.name, lx, ly);
    }

    // 玩家目前位置（高對比閃爍十字準心）
    const px = (player.x / TILE_SIZE) * cellW;
    const py = (player.y / TILE_SIZE) * cellH;
    const blink = Math.floor(time * 5) % 2 === 0;
    worldCtx.strokeStyle = '#ffffff';
    worldCtx.lineWidth = 1.5;
    worldCtx.beginPath();
    worldCtx.arc(px, py, blink ? 5.5 : 4.2, 0, Math.PI * 2);
    worldCtx.stroke();
    worldCtx.fillStyle = '#ff4b57';
    worldCtx.beginPath();
    worldCtx.arc(px, py, 3, 0, Math.PI * 2);
    worldCtx.fill();
  }
}
