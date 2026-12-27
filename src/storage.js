// localStorage 自動存檔與讀檔管理
import { SAVE_KEY } from './config.js';

export function saveGame(payload) {
  try {
    const data = {
      version: 1,
      savedAt: Date.now(),
      ...payload,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !parsed.player || !parsed.map) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function getSaveSummary() {
  const data = loadGame();
  if (!data) return null;
  return {
    level: data.player.level ?? 1,
    explorePct: data.explorePct ?? 0,
    bossDefeated: Boolean(data.bossDefeated),
    coins: data.player.coins ?? 0,
    playTime: data.playTime ?? 0,
  };
}
