// 遊戲常數、瓦片定義、武器與怪物數值設定（方便後續擴充關卡與內容）

export const TILE_SIZE = 16;
export const MAP_W = 44;
export const MAP_H = 44;
export const VISION_RADIUS = 6.2;

export const GAME_STATE = {
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  DIALOG: 'DIALOG',
  MENU: 'MENU',
  GAMEOVER: 'GAMEOVER',
  VICTORY: 'VICTORY',
};

export const TILE = {
  WATER: 0,
  SAND: 1,
  GRASS: 2,
  FLOWER: 3,
  FOREST: 4,
  PATH: 5,
  WALL: 6,
  FLOOR: 7,
  DOOR: 8,
  BRIDGE: 9,
  TORCH: 10,
  SPRING: 11,
  ALTAR: 12,
  PILLAR: 13,
  OPEN_DOOR: 14,
  DEEP_WATER: 15,
};

export const SOLID_TILES = new Set([
  TILE.WATER,
  TILE.DEEP_WATER,
  TILE.FOREST,
  TILE.WALL,
  TILE.DOOR,
  TILE.PILLAR,
  TILE.TORCH,
]);

export const WEAPONS = [
  { id: 'wood', name: '探險木劍', bonus: 0, color: '#c48f55', tip: '#e3bb84', range: 19 },
  { id: 'iron', name: '古鐵短劍', bonus: 4, color: '#b7c7cf', tip: '#ecf6fa', range: 21 },
  { id: 'steel', name: '精鋼寬劍', bonus: 7, color: '#8ac0d8', tip: '#e4f8ff', range: 22 },
  { id: 'mythril', name: '秘銀聖劍', bonus: 12, color: '#f2d36b', tip: '#fffbe0', range: 24 },
];

export const ENEMY_TYPES = {
  slime: {
    name: '翡翠史萊姆',
    hp: 16,
    atk: 4,
    speed: 26,
    exp: 10,
    coins: 6,
    aggro: 74,
    radius: 6,
  },
  bat: {
    name: '遺跡夜蝠',
    hp: 14,
    atk: 5,
    speed: 44,
    exp: 12,
    coins: 7,
    aggro: 88,
    radius: 5,
  },
  skeleton: {
    name: '枯骨守衛',
    hp: 34,
    atk: 8,
    speed: 34,
    exp: 22,
    coins: 14,
    aggro: 84,
    radius: 6,
  },
  golem: {
    name: '石紋衛兵',
    hp: 62,
    atk: 12,
    speed: 26,
    exp: 42,
    coins: 28,
    aggro: 78,
    radius: 7,
  },
  boss: {
    name: '翡翠守護巨像',
    hp: 185,
    atk: 15,
    speed: 28,
    exp: 150,
    coins: 120,
    aggro: 160,
    radius: 13,
    isBoss: true,
  },
};

export const ZONES = [
  { id: 'camp', name: '低語海灘', x1: 12, y1: 31, x2: 32, y2: 43 },
  { id: 'forest', name: '迷霧翡翠林', x1: 0, y1: 18, x2: 18, y2: 42 },
  { id: 'coast', name: '珊瑚破船遺跡', x1: 26, y1: 18, x2: 43, y2: 42 },
  { id: 'outer', name: '外環石柱聖域', x1: 10, y1: 10, x2: 34, y2: 24 },
  { id: 'vault', name: '星紋秘寶室', x1: 1, y1: 3, x2: 11, y2: 16 },
  { id: 'boss', name: '古神祭壇', x1: 14, y1: 1, x2: 30, y2: 11 },
];

export const COLORS = {
  fogUnexplored: '#101d19',
  fogDim: 'rgba(13, 24, 20, 0.56)',
  minimapUnexplored: '#0d1915',
};

export const SAVE_KEY = 'emerald_ruins_save_v1';
export const MUTE_KEY = 'emerald_ruins_mute_v1';
export const POTION_HEAL_RATIO = 0.65;
export const POTION_MIN_HEAL = 28;
