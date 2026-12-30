// 遊戲常數、瓦片定義、6階武器與怪物數值設定（支援高精細像素渲染與擴充地圖）

export const TILE_SIZE = 16; // 邏輯世界座標單位（渲染層以 2x 高精細 32×32 繪製）
export const RENDER_SCALE = 2; // 每一邏輯單位對應 2 個畫布像素（16×16 → 32×32 精細像素）
export const MAP_W = 56;
export const MAP_H = 56;
export const VISION_RADIUS = 6.8;

export const GAME_STATE = {
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  DIALOG: 'DIALOG',
  MENU: 'MENU',
  MAP: 'MAP',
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
  CRYSTAL: 16,     // 礦坑發光水晶柱
  WOOD_DECK: 17,   // 破船甲板 / 湖邊木棧道
  DARK_FLOOR: 18,  // 幽影礦坑岩地
  DARK_WALL: 19,   // 幽影礦坑岩壁
  MUSHROOM: 20,    // 林間發光菇草地
};

export const SOLID_TILES = new Set([
  TILE.WATER,
  TILE.DEEP_WATER,
  TILE.FOREST,
  TILE.WALL,
  TILE.DARK_WALL,
  TILE.DOOR,
  TILE.PILLAR,
  TILE.TORCH,
  TILE.CRYSTAL,
]);

export const WEAPONS = [
  {
    id: 'wood',
    name: '探險木劍',
    bonus: 0,
    color: '#c48f55',
    edge: '#e3bb84',
    hilt: '#6c4926',
    guard: '#9b7444',
    arc: 'rgba(255, 246, 209, 0.72)',
    spark: '#f4df9b',
    range: 20,
    width: 3,
    style: 'wood',
  },
  {
    id: 'iron',
    name: '古鐵短劍',
    bonus: 4,
    color: '#9fb2bd',
    edge: '#eaf6fc',
    hilt: '#564133',
    guard: '#d0a357',
    arc: 'rgba(220, 242, 255, 0.8)',
    spark: '#d6f2ff',
    range: 22,
    width: 3.5,
    style: 'iron',
  },
  {
    id: 'steel',
    name: '精鋼寬劍',
    bonus: 7,
    color: '#6fb3d2',
    edge: '#e5faff',
    hilt: '#2e4c63',
    guard: '#c9d7e0',
    arc: 'rgba(130, 224, 255, 0.82)',
    spark: '#8be4ff',
    range: 23,
    width: 4.5,
    style: 'broad',
  },
  {
    id: 'flame',
    name: '赤焰長刀',
    bonus: 10,
    color: '#d95340',
    edge: '#ffd36b',
    hilt: '#4e2421',
    guard: '#f0b649',
    arc: 'rgba(255, 130, 64, 0.85)',
    spark: '#ffaa47',
    range: 25,
    width: 4,
    style: 'flame',
  },
  {
    id: 'mythril',
    name: '秘銀聖劍',
    bonus: 13,
    color: '#f2d36b',
    edge: '#fffdf0',
    hilt: '#3f5a75',
    guard: '#ffe68c',
    arc: 'rgba(255, 236, 135, 0.88)',
    spark: '#fff2a6',
    range: 26,
    width: 4.5,
    style: 'holy',
  },
  {
    id: 'dragon',
    name: '翡翠龍牙劍',
    bonus: 17,
    color: '#34d498',
    edge: '#d4fff0',
    hilt: '#1c4036',
    guard: '#f5d264',
    arc: 'rgba(72, 247, 186, 0.9)',
    spark: '#70ffd0',
    range: 28,
    width: 5,
    style: 'dragon',
  },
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
    hp: 15,
    atk: 5,
    speed: 44,
    exp: 12,
    coins: 7,
    aggro: 90,
    radius: 5,
  },
  skeleton: {
    name: '枯骨守衛',
    hp: 36,
    atk: 8,
    speed: 34,
    exp: 24,
    coins: 15,
    aggro: 86,
    radius: 6,
  },
  golem: {
    name: '石紋衛兵',
    hp: 66,
    atk: 12,
    speed: 26,
    exp: 44,
    coins: 30,
    aggro: 82,
    radius: 7,
  },
  boss: {
    name: '翡翠守護巨像',
    hp: 210,
    atk: 16,
    speed: 29,
    exp: 160,
    coins: 150,
    aggro: 168,
    radius: 13,
    isBoss: true,
  },
};

export const ZONES = [
  { id: 'camp', name: '低語海灘', labelX: 28, labelY: 48, x1: 18, y1: 42, x2: 38, y2: 55 },
  { id: 'lake', name: '翠湖木棧道', labelX: 16, labelY: 46, x1: 2, y1: 41, x2: 18, y2: 53 },
  { id: 'forest', name: '迷霧翡翠林', labelX: 9, labelY: 31, x1: 1, y1: 20, x2: 18, y2: 40 },
  { id: 'coast', name: '珊瑚破船遺跡', labelX: 46, labelY: 30, x1: 38, y1: 19, x2: 54, y2: 40 },
  { id: 'cavern', name: '幽影水晶礦坑', labelX: 46, labelY: 46, x1: 38, y1: 41, x2: 54, y2: 53 },
  { id: 'outer', name: '外環石柱聖域', labelX: 28, labelY: 19, x1: 15, y1: 12, x2: 40, y2: 26 },
  { id: 'vault', name: '星紋秘寶室', labelX: 8, labelY: 10, x1: 2, y1: 3, x2: 14, y2: 18 },
  { id: 'boss', name: '古神祭壇', labelX: 28, labelY: 6, x1: 18, y1: 1, x2: 37, y2: 11 },
];

export const COLORS = {
  fogUnexplored: '#0d1915',
  fogDim: 'rgba(10, 20, 17, 0.56)',
  minimapUnexplored: '#0b1512',
};

export const SAVE_KEY = 'emerald_ruins_save_v2';
export const MUTE_KEY = 'emerald_ruins_mute_v1';
export const POTION_HEAL_RATIO = 0.65;
export const POTION_MIN_HEAL = 28;
