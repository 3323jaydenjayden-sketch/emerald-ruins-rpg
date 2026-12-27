# 翡翠遺跡：失落之島

專為手機直式螢幕設計的復古像素風 HTML5 2D 俯視角探險 RPG。無外部圖片或音效素材檔，無需建置工具。

## 執行方式

由於專案使用原生 ES Modules，請透過任一靜態伺服器開啟：

```bash
# Python 3
python3 -m http.server 8080

# 或 Node.js
npx serve .
```

接著在瀏覽器開啟 `http://localhost:8080`（建議使用手機直式螢幕或桌面開發者工具切換 `390x844` 比例體驗）。

> 如果想直接雙擊開啟（不啟動伺服器），也可以開啟本機單檔版 `emerald-ruins-standalone.html`。

## 操作說明

- **手機觸控**：左下虛擬十字鍵移動（支援滑動轉向與多點觸控）、**A** 攻擊/互動（對話、開寶箱、開門、喝聖泉）、**B** 補血藥水，上方提供 `存檔`、`選單`、`音效開/已靜音`。
- **電腦鍵盤**：`WASD` / 方向鍵移動、`空白鍵` / `Enter` 攻擊或互動、`E` / `B` 補血、`M` 靜音、`Esc` / `P` 選單。

## 檔案結構

- `index.html`：直式 65% / 35% 掌機介面與覆蓋層
- `style.css`：`100dvh` 鎖定、防誤觸規則與掌機外觀樣式
- `src/config.js`：瓦片枚舉、武器、怪物與 Boss 數值表
- `src/audio.js`：Web Audio API 8-bit 音效合成器
- `src/sprites.js`：純 Canvas 程式化像素繪圖
- `src/map.js`：`44 × 44` 荒島遺跡地圖、戰爭迷霧、互動物件與小地圖
- `src/player.js`：移動碰撞、揮劍判定、升級曲線與背包
- `src/combat.js`：即時戰鬥、怪物 AI、Boss 二階段攻擊與特效
- `src/storage.js`：`localStorage` 自動存檔與讀檔
- `src/ui.js`：HUD、打字機對話框、多點觸控與鍵盤綁定
- `src/main.js`：遊戲主迴圈與狀態機
