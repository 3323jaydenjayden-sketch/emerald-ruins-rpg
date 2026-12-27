// HUD、對話打字機、覆蓋畫面、多點觸控虛擬十字鍵與鍵盤綁定
import { audio } from './audio.js';
import { GAME_STATE } from './config.js';

export class UIController {
  constructor(handlers) {
    this.handlers = handlers;

    this.el = {
      hud: document.getElementById('hud'),
      hpFill: document.getElementById('hp-fill'),
      hpText: document.getElementById('hp-text'),
      statLv: document.getElementById('stat-lv'),
      expFill: document.getElementById('exp-fill'),
      statCoin: document.getElementById('stat-coin'),
      statKey: document.getElementById('stat-key'),
      statPot: document.getElementById('stat-pot'),
      statWeapon: document.getElementById('stat-weapon'),
      explorePct: document.getElementById('explore-pct'),
      bossHud: document.getElementById('boss-hud'),
      bossFill: document.getElementById('boss-fill'),
      toast: document.getElementById('toast'),
      zoneBanner: document.getElementById('zone-banner'),
      dialogBox: document.getElementById('dialog-box'),
      dialogSpeaker: document.getElementById('dialog-speaker'),
      dialogText: document.getElementById('dialog-text'),
      titleOverlay: document.getElementById('title-overlay'),
      saveSummary: document.getElementById('save-summary'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      menuOverlay: document.getElementById('menu-overlay'),
      menuStats: document.getElementById('menu-stats'),
      menuGoalText: document.getElementById('menu-goal-text'),
      btnMenuHeal: document.getElementById('btn-menu-heal'),
      btnMenuSave: document.getElementById('btn-menu-save'),
      btnMenuResume: document.getElementById('btn-menu-resume'),
      btnMenuTitle: document.getElementById('btn-menu-title'),
      gameoverOverlay: document.getElementById('gameover-overlay'),
      gameoverStats: document.getElementById('gameover-stats'),
      btnRespawn: document.getElementById('btn-respawn'),
      btnOverRestart: document.getElementById('btn-over-restart'),
      victoryOverlay: document.getElementById('victory-overlay'),
      victoryStats: document.getElementById('victory-stats'),
      btnVictoryContinue: document.getElementById('btn-victory-continue'),
      btnVictoryNew: document.getElementById('btn-victory-new'),
      btnSave: document.getElementById('btn-save'),
      btnMenu: document.getElementById('btn-menu'),
      btnMute: document.getElementById('btn-mute'),
      dpad: document.getElementById('dpad'),
      btnA: document.getElementById('btn-a'),
      btnB: document.getElementById('btn-b'),
      handheld: document.getElementById('handheld'),
    };

    // 多點觸控方向狀態
    this.touchVec = { x: 0, y: 0 };
    this.dpadPointerId = null;
    this.keyDirs = new Set();

    // 對話打字機狀態
    this.dialogQueue = [];
    this.dialogSpeaker = '';
    this.dialogFullText = '';
    this.dialogShownChars = 0;
    this.dialogTimer = 0;
    this.dialogDoneCallback = null;

    this.toastTimer = 0;
    this.zoneTimer = 0;

    this._bindButtons();
    this._bindDpad();
    this._bindKeyboard();
    this.updateMuteButton();

    // 防止長按跳出系統右鍵或選單
    this.el.handheld.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _bindButtons() {
    const unlock = () => audio.unlock();

    this.el.btnContinue.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onContinue?.();
    });
    this.el.btnNewGame.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onNewGame?.();
    });
    this.el.btnMenuHeal.addEventListener('click', () => {
      unlock();
      this.handlers.onButtonB?.();
    });
    this.el.btnMenuSave.addEventListener('click', () => {
      unlock();
      this.handlers.onSave?.();
    });
    this.el.btnMenuResume.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onResume?.();
    });
    this.el.btnMenuTitle.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onReturnTitle?.();
    });
    this.el.btnRespawn.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onRespawn?.();
    });
    this.el.btnOverRestart.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onNewGame?.();
    });
    this.el.btnVictoryContinue.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onVictoryContinue?.();
    });
    this.el.btnVictoryNew.addEventListener('click', () => {
      unlock();
      audio.uiClick();
      this.handlers.onNewGame?.();
    });

    this.el.btnSave.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      this.handlers.onSave?.();
    });
    this.el.btnMenu.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      this.handlers.onToggleMenu?.();
    });
    this.el.btnMute.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.toggleMute();
      this.updateMuteButton();
    });

    // A 鍵與 B 鍵支援獨立多點觸控（可邊按十字鍵邊連點攻擊/喝藥）
    const bindActionBtn = (btn, cb) => {
      const activeIds = new Set();
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        unlock();
        activeIds.add(e.pointerId);
        btn.classList.add('active');
        cb();
      });
      const release = (e) => {
        activeIds.delete(e.pointerId);
        if (activeIds.size === 0) btn.classList.remove('active');
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    };

    bindActionBtn(this.el.btnA, () => this.handlers.onButtonA?.());
    bindActionBtn(this.el.btnB, () => this.handlers.onButtonB?.());
    this.el.dialogBox.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      this.handlers.onButtonA?.();
    });
  }

  _bindDpad() {
    const dpad = this.el.dpad;
    const arms = {
      up: dpad.querySelector('.dpad-up'),
      down: dpad.querySelector('.dpad-down'),
      left: dpad.querySelector('.dpad-left'),
      right: dpad.querySelector('.dpad-right'),
    };

    const setHighlight = (vx, vy) => {
      arms.up.classList.toggle('active', vy < -0.3);
      arms.down.classList.toggle('active', vy > 0.3);
      arms.left.classList.toggle('active', vx < -0.3);
      arms.right.classList.toggle('active', vx > 0.3);
    };

    const updateFromPoint = (clientX, clientY) => {
      const rect = dpad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const deadZone = rect.width * 0.1;

      if (dist < deadZone) {
        this.touchVec.x = 0;
        this.touchVec.y = 0;
        setHighlight(0, 0);
        return;
      }

      // 8 方向平滑量化，讓拇指斜滑也精準跟手
      const nx = dx / dist;
      const ny = dy / dist;
      const threshold = 0.36;
      const sx = Math.abs(nx) > threshold ? Math.sign(nx) : 0;
      const sy = Math.abs(ny) > threshold ? Math.sign(ny) : 0;
      const norm = Math.hypot(sx, sy) || 1;
      this.touchVec.x = sx / norm;
      this.touchVec.y = sy / norm;
      setHighlight(this.touchVec.x, this.touchVec.y);
    };

    const clearDpad = () => {
      this.dpadPointerId = null;
      this.touchVec.x = 0;
      this.touchVec.y = 0;
      setHighlight(0, 0);
    };

    dpad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      if (this.dpadPointerId !== null) return;
      this.dpadPointerId = e.pointerId;
      try {
        dpad.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      updateFromPoint(e.clientX, e.clientY);
    });

    dpad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.dpadPointerId) return;
      e.preventDefault();
      updateFromPoint(e.clientX, e.clientY);
    });

    dpad.addEventListener('pointerup', (e) => {
      if (e.pointerId !== this.dpadPointerId) return;
      clearDpad();
    });
    dpad.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== this.dpadPointerId) return;
      clearDpad();
    });
  }

  _bindKeyboard() {
    const dirMap = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    };

    window.addEventListener('keydown', (e) => {
      if (dirMap[e.code]) {
        e.preventDefault();
        this.keyDirs.add(dirMap[e.code]);
        return;
      }
      if (e.repeat) return;
      audio.unlock();
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') {
        e.preventDefault();
        this.handlers.onButtonA?.();
      } else if (e.code === 'KeyE' || e.code === 'KeyB' || e.code === 'KeyK') {
        e.preventDefault();
        this.handlers.onButtonB?.();
      } else if (e.code === 'KeyM') {
        audio.toggleMute();
        this.updateMuteButton();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        this.handlers.onToggleMenu?.();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (dirMap[e.code]) {
        this.keyDirs.delete(dirMap[e.code]);
      }
    });

    window.addEventListener('blur', () => {
      this.keyDirs.clear();
      this.touchVec.x = 0;
      this.touchVec.y = 0;
    });
  }

  getInputVector() {
    let x = this.touchVec.x;
    let y = this.touchVec.y;
    if (this.keyDirs.has('left')) x -= 1;
    if (this.keyDirs.has('right')) x += 1;
    if (this.keyDirs.has('up')) y -= 1;
    if (this.keyDirs.has('down')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      return { x: x / len, y: y / len };
    }
    return { x, y };
  }

  updateMuteButton() {
    this.el.btnMute.textContent = audio.muted ? '已靜音' : '音效開';
    this.el.btnMute.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
    this.el.btnMute.classList.toggle('muted', audio.muted);
  }

  updateHUD(player, explorePct, boss) {
    const ratio = player.maxHp > 0 ? player.hp / player.maxHp : 0;
    this.el.hpFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    this.el.hpFill.style.backgroundColor =
      ratio > 0.5 ? '#58d66b' : ratio > 0.25 ? '#f0a83f' : '#e64949';
    this.el.hpText.textContent = `${player.hp}/${player.maxHp}`;
    this.el.statLv.textContent = `LV${player.level}`;
    this.el.expFill.style.width = `${Math.min(100, (player.exp / player.nextExp) * 100)}%`;
    this.el.statCoin.textContent = `G ${player.coins}`;
    this.el.statKey.textContent = `鑰 ${player.keys}`;
    this.el.statPot.textContent = `藥 ${player.potions}`;
    const w = player.getWeapon();
    this.el.statWeapon.textContent = `${w.name} · ATK ${player.getAtk()}`;
    this.el.explorePct.textContent = `${explorePct}%`;

    if (boss && boss.alive) {
      this.el.bossHud.classList.remove('hidden');
      this.el.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      this.el.bossHud.classList.add('hidden');
    }
  }

  showToast(message, duration = 2.1) {
    this.el.toast.textContent = message;
    this.el.toast.classList.remove('hidden');
    this.toastTimer = duration;
  }

  showZoneBanner(name) {
    this.el.zoneBanner.textContent = `— ${name} —`;
    this.el.zoneBanner.classList.remove('hidden');
    this.zoneTimer = 2.2;
  }

  startDialog(speaker, lines, onDone = null) {
    this.dialogSpeaker = speaker;
    this.dialogQueue = Array.isArray(lines) ? [...lines] : [String(lines)];
    this.dialogDoneCallback = onDone;
    this._nextDialogLine();
    this.el.dialogBox.classList.remove('hidden');
  }

  _nextDialogLine() {
    if (this.dialogQueue.length === 0) {
      this.el.dialogBox.classList.add('hidden');
      const cb = this.dialogDoneCallback;
      this.dialogDoneCallback = null;
      cb?.();
      return false;
    }
    this.dialogFullText = this.dialogQueue.shift();
    this.dialogShownChars = 0;
    this.dialogTimer = 0;
    this.el.dialogSpeaker.textContent = this.dialogSpeaker;
    this.el.dialogText.textContent = '';
    return true;
  }

  advanceDialog() {
    if (this.dialogShownChars < this.dialogFullText.length) {
      this.dialogShownChars = this.dialogFullText.length;
      this.el.dialogText.textContent = this.dialogFullText;
      return true;
    }
    audio.uiClick();
    return this._nextDialogLine();
  }

  updateTimers(dt, inDialog) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.classList.add('hidden');
    }
    if (this.zoneTimer > 0) {
      this.zoneTimer -= dt;
      if (this.zoneTimer <= 0) this.el.zoneBanner.classList.add('hidden');
    }
    if (inDialog && this.dialogShownChars < this.dialogFullText.length) {
      this.dialogTimer += dt;
      const charsPerSec = 36;
      const step = Math.floor(this.dialogTimer * charsPerSec);
      if (step > 0) {
        this.dialogTimer -= step / charsPerSec;
        this.dialogShownChars = Math.min(this.dialogFullText.length, this.dialogShownChars + step);
        this.el.dialogText.textContent = this.dialogFullText.slice(0, this.dialogShownChars);
        audio.dialogBlip();
      }
    }
  }

  syncState(state, extra = {}) {
    this.el.titleOverlay.classList.toggle('hidden', state !== GAME_STATE.TITLE);
    this.el.menuOverlay.classList.toggle('hidden', state !== GAME_STATE.MENU);
    this.el.gameoverOverlay.classList.toggle('hidden', state !== GAME_STATE.GAMEOVER);
    this.el.victoryOverlay.classList.toggle('hidden', state !== GAME_STATE.VICTORY);
    this.el.hud.classList.toggle('hidden', state === GAME_STATE.TITLE);
    if (state !== GAME_STATE.DIALOG) {
      this.el.dialogBox.classList.add('hidden');
    }

    if (state === GAME_STATE.TITLE) {
      const summary = extra.saveSummary;
      if (summary) {
        this.el.btnContinue.classList.remove('hidden');
        this.el.saveSummary.classList.remove('hidden');
        const status = summary.bossDefeated ? '已通關' : `探索 ${summary.explorePct}%`;
        this.el.saveSummary.textContent = `存檔：LV${summary.level} · ${status} · 金幣 ${summary.coins}`;
      } else {
        this.el.btnContinue.classList.add('hidden');
        this.el.saveSummary.classList.add('hidden');
      }
    }

    if (state === GAME_STATE.MENU && extra.player) {
      const p = extra.player;
      const timeText = formatTime(extra.playTime || 0);
      this.el.menuStats.innerHTML = `
        <div class="menu-stat-item">等級：LV ${p.level}</div>
        <div class="menu-stat-item">攻擊：${p.getAtk()}</div>
        <div class="menu-stat-item">生命：${p.hp}/${p.maxHp}</div>
        <div class="menu-stat-item">藥水：${p.potions} 瓶</div>
        <div class="menu-stat-item">鑰匙：${p.keys} 把</div>
        <div class="menu-stat-item">金幣：${p.coins} G</div>
        <div class="menu-stat-item">探索：${extra.explorePct}%</div>
        <div class="menu-stat-item">耗時：${timeText}</div>
      `;
      this.el.menuGoalText.textContent = extra.goalText || '集齊古紋鑰匙，開啟北方祭壇擊敗巨像。';
    }

    if (state === GAME_STATE.GAMEOVER && extra.player) {
      this.el.gameoverStats.textContent = `LV${extra.player.level} · 探索 ${extra.explorePct}% · 金幣 ${extra.player.coins} G`;
    }

    if (state === GAME_STATE.VICTORY && extra.player) {
      const p = extra.player;
      this.el.victoryStats.innerHTML = `
        <div class="menu-stat-item">最終等級：LV ${p.level}</div>
        <div class="menu-stat-item">探索進度：${extra.explorePct}%</div>
        <div class="menu-stat-item">收集金幣：${p.coins} G</div>
        <div class="menu-stat-item">冒險耗時：${formatTime(extra.playTime || 0)}</div>
      `;
    }
  }
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
