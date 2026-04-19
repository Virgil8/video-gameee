import { ROLES } from "./config.js";

// Minimal DOM updater. Keeps all UI tweaks in one place.

const $ = (id) => document.getElementById(id);

export function initPlayerPanel(players) {
  const panel = $("players-panel");
  panel.innerHTML = "";
  for (const p of players) {
    const card = document.createElement("div");
    card.className = "player-card" + (p.isAI ? " ai" : "");
    card.style.setProperty("--pc", p.role.cssColor);
    card.innerHTML = `
      <div class="pc-head">
        <span>${p.role.emoji} J${p.slotIndex + 1}</span>
      </div>
      <div class="pc-role">${p.role.label}</div>
      <div class="pc-hint" data-slot="${p.slotIndex}">${p.role.hint}</div>
    `;
    panel.appendChild(card);
  }
}

export function updatePlayerHint(slotIndex, hint) {
  const el = document.querySelector(`.pc-hint[data-slot="${slotIndex}"]`);
  if (el && el.textContent !== hint) el.textContent = hint;
}

export function updateStats(ship, course, mood) {
  $("bar-ship").style.width = Math.max(0, Math.min(100, ship)) + "%";
  $("bar-course").style.width = Math.max(0, Math.min(100, course)) + "%";
  $("bar-mood").style.width = Math.max(0, Math.min(100, mood)) + "%";
  tintBar("bar-ship", ship);
  tintBar("bar-course", course);
  tintBar("bar-mood", mood);
}

function tintBar(id, value) {
  const el = $(id);
  if (!el) return;
  if (value < 25) el.style.filter = "hue-rotate(-40deg) saturate(1.4)";
  else if (value < 50) el.style.filter = "hue-rotate(-15deg)";
  else el.style.filter = "none";
}

export function updateTimer(remaining) {
  const m = Math.floor(remaining / 60);
  const s = Math.floor(remaining % 60);
  $("timer").textContent =
    (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

let toastHideTimer = null;
export function toast(message, duration = 1600) {
  const el = $("toast");
  el.innerHTML = message;
  el.classList.add("show");
  clearTimeout(toastHideTimer);
  toastHideTimer = setTimeout(() => el.classList.remove("show"), duration);
}

export function showEnd(win, stats) {
  $("end-title").textContent = win ? "🌅 Terre en vue !" : "☠ L'arche a coulé…";
  $("end-message").textContent = win
    ? "Bravo l'équipage ! Vous avez tenu jusqu'à la Terre Promise."
    : "L'équipage a vaillamment résisté, mais la mer a eu le dernier mot.";
  const s = stats;
  $("end-stats").innerHTML = `
    <div><b>Animaux survivants :</b> ${s.animalsAlive} / ${s.animalsTotal}</div>
    <div><b>Santé moyenne des animaux :</b> ${Math.round(s.avgHealth)} / 100</div>
    <div><b>État final du bateau :</b> ${Math.round(s.ship)} / 100</div>
    <div><b>Fuites colmatées :</b> ${s.leaksPatched}</div>
    <div><b>Animaux nourris :</b> ${s.feedings}</div>
    <div><b>Score final :</b> ${s.score}</div>
  `;
  $("end-screen").classList.remove("hidden");
}

export function hideEnd() {
  $("end-screen").classList.add("hidden");
}
