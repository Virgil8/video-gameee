import { PLAYER_KEYS } from "./config.js";

// Tracks the raw key state and exposes a per-slot {mx, my, action, actionDown}
// snapshot so the game loop never touches window events directly.

const keys = new Set();
const actionEdge = new Set();

window.addEventListener("keydown", (e) => {
  if (!keys.has(e.code)) actionEdge.add(e.code);
  keys.add(e.code);
  // Prevent page scroll on arrow keys / space while playing.
  if (
    e.code === "Space" ||
    e.code.startsWith("Arrow") ||
    e.code.startsWith("Numpad")
  ) {
    e.preventDefault();
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

window.addEventListener("blur", () => {
  keys.clear();
  actionEdge.clear();
});

function anyDown(list) {
  for (const k of list) if (keys.has(k)) return true;
  return false;
}

function anyPressed(list) {
  for (const k of list) if (actionEdge.has(k)) return true;
  return false;
}

export function sampleInputs(slotCount) {
  const out = [];
  for (let i = 0; i < slotCount; i++) {
    const cfg = PLAYER_KEYS[i];
    const up = anyDown(cfg.move.up) ? 1 : 0;
    const down = anyDown(cfg.move.down) ? 1 : 0;
    const left = anyDown(cfg.move.left) ? 1 : 0;
    const right = anyDown(cfg.move.right) ? 1 : 0;
    let mx = right - left;
    let my = up - down;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    out.push({
      mx,
      my,
      actionDown: anyDown(cfg.action),
      actionPressed: anyPressed(cfg.action),
    });
  }
  return out;
}

export function endFrame() {
  actionEdge.clear();
}
