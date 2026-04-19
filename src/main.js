import * as THREE from "three";
import { createWorld, updateOcean, updateWeather } from "./world.js";
import { createGame, tickGame } from "./game.js";
import { hideEnd } from "./hud.js";

const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (camera) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
}
window.addEventListener("resize", resize);

const world = createWorld(renderer);
const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.1,
  600,
);
camera.position.set(0, 22, 28);
camera.lookAt(0, 2, 0);
resize();

let game = null;
let running = false;
let last = performance.now();

// --- Menu wiring ---------------------------------------------------------
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");
const restartBtn = document.getElementById("restart-btn");

let chosenPlayers = 4;
for (const btn of document.querySelectorAll(".ps-buttons button")) {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".ps-buttons button")
      .forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    chosenPlayers = parseInt(btn.dataset.players, 10);
  });
}

startBtn.addEventListener("click", () => {
  startScreen.style.display = "none";
  startGame();
});

restartBtn.addEventListener("click", () => {
  hideEnd();
  resetWorldChildren();
  startGame();
});

function resetWorldChildren() {
  // Remove previous game entities from the ark.
  const ark = world.ark;
  const toRemove = [];
  for (const c of ark.children) {
    if (
      c.name &&
      (c.name.startsWith("player-") ||
        c.name.startsWith("animal-") ||
        c.name.startsWith("station-"))
    ) {
      toRemove.push(c);
    }
  }
  for (const c of toRemove) ark.remove(c);
}

function startGame() {
  game = createGame(world, chosenPlayers);
  running = true;
  last = performance.now();
}

// --- Render loop ---------------------------------------------------------
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (game && running) {
    tickGame(game, dt);
    if (!game.running) running = false;
  }

  updateOcean(world, t, game ? game.stormFactor : 0);
  updateWeather(world, game ? game.stormFactor : 0);

  // Gentle camera drift so the world feels alive even on menu.
  const orbitT = t * 0.08;
  const dist = 30;
  const targetX = Math.sin(orbitT) * 1.5;
  const targetZ = 26 + Math.cos(orbitT) * 1.5;
  camera.position.x += (targetX - camera.position.x) * 0.02;
  camera.position.z += (targetZ - camera.position.z) * 0.02;
  camera.position.y = 20 + Math.sin(t * 0.2) * 0.3;
  camera.lookAt(0, 2, 0);

  renderer.render(world.scene, camera);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
