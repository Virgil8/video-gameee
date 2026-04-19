import * as THREE from "three";
import { CONFIG, ROLES, ANIMALS } from "./config.js";
import { sampleInputs, endFrame as endInputFrame } from "./input.js";
import { buildPlayer, buildCarriable, animatePlayer } from "./player.js";
import { buildAnimal, tickAnimal, moodKey, updateMoodBubble } from "./animal.js";
import {
  buildStation,
  animateStation,
  buildLeak,
  animateLeak,
} from "./station.js";
import {
  initPlayerPanel,
  updatePlayerHint,
  updateStats,
  updateTimer,
  toast,
  showEnd,
} from "./hud.js";

// All coordinates are in the ark's local space. Stations, pens and leak
// anchors live on the deck at y=CONFIG.ark.deckY (leaks raise slightly).

const DECK_Y = CONFIG.ark.deckY + 0.16;
const PEN_POSITIONS = [
  new THREE.Vector3(-6, DECK_Y, -4.2),
  new THREE.Vector3(-1, DECK_Y, -4.2),
  new THREE.Vector3(-6, DECK_Y, 4.2),
  new THREE.Vector3(-1, DECK_Y, 4.2),
];
const STATION_POSITIONS = {
  helm: new THREE.Vector3(-11, DECK_Y, 0),
  vet: new THREE.Vector3(4.5, DECK_Y, -4.2),
  kitchen: new THREE.Vector3(4.5, DECK_Y, 4.2),
  toolshed: new THREE.Vector3(11, DECK_Y, 0),
};
const ROLE_TO_STATION = {
  captain: "helm",
  vet: "vet",
  cook: "kitchen",
  sailor: "toolshed",
};
const CARRY_BY_ROLE = {
  vet: "bandage",
  cook: "food",
  sailor: "wrench",
};

// Bounds the players can move within on the deck.
const DECK_BOUNDS = {
  minX: -14.5,
  maxX: 14.5,
  minZ: -5.3,
  maxZ: 5.3,
};

export function createGame(world, numHumans) {
  const state = {
    world,
    numHumans,
    players: [],
    animals: [],
    stations: {},
    leaks: [],
    time: 0,
    stormFactor: 0, // 0..1
    ship: 100,
    course: 100,
    mood: 100,
    nextLeakAt: 8 + Math.random() * 6,
    running: true,
    won: false,
    score: 0,
    stats: { feedings: 0, heals: 0, leaksPatched: 0 },
  };

  // --- Stations ---
  for (const role of ROLES) {
    const skey = ROLE_TO_STATION[role.id];
    const pos = STATION_POSITIONS[skey];
    const st = buildStation(skey, pos, role.emoji, role.threeColor);
    world.ark.add(st);
    state.stations[role.id] = st;
  }

  // --- Animals (one per pen) ---
  for (let i = 0; i < ANIMALS.length; i++) {
    const a = buildAnimal(ANIMALS[i], PEN_POSITIONS[i]);
    world.ark.add(a);
    state.animals.push(a);
  }

  // --- Players ---
  for (let i = 0; i < 4; i++) {
    const role = ROLES[i];
    const isAI = i >= numHumans;
    const p = buildPlayer(i, role, isAI);
    const start = STATION_POSITIONS[ROLE_TO_STATION[role.id]].clone();
    start.x += 1.8;
    start.y = DECK_Y;
    p.position.copy(start);
    world.ark.add(p);
    state.players.push({
      slotIndex: i,
      role,
      isAI,
      mesh: p,
      carrying: null,
      interactHold: 0,
      nearest: null,
      aiGoal: null,
      aiCooldown: 0,
    });
  }

  initPlayerPanel(state.players);
  return state;
}

export function tickGame(state, dt) {
  if (!state.running) return;

  state.time += dt;
  const timeLeft = Math.max(0, CONFIG.duration - state.time);

  // Storm ramps up then down.
  updateStormFactor(state);

  // Spawn leaks.
  state.nextLeakAt -= dt;
  if (state.nextLeakAt <= 0) {
    spawnLeak(state);
    const { stormFactor } = state;
    const a = stormFactor > 0.4
      ? CONFIG.leaks.spawnMinStorm
      : CONFIG.leaks.spawnMinCalm;
    const b = stormFactor > 0.4
      ? CONFIG.leaks.spawnMaxStorm
      : CONFIG.leaks.spawnMaxCalm;
    state.nextLeakAt = a + Math.random() * (b - a);
  }

  // Sample inputs for all human slots.
  const inputs = sampleInputs(state.numHumans);

  // Update players.
  for (const p of state.players) {
    const input = p.isAI ? aiInput(p, state, dt) : inputs[p.slotIndex];
    movePlayer(p, input, dt);
    resolveNearest(p, state);
    handleInteraction(p, input, state, dt);
    const moving = Math.hypot(input.mx, input.my) > 0.05;
    animatePlayer(p.mesh, dt, moving);
    updateHintFor(p);
  }

  // Update animals.
  for (const a of state.animals) {
    const bite = tickAnimal(a, dt, state.stormFactor);
    if (bite) handleBite(state, a, bite);
    const key = moodKey(a.userData);
    updateMoodBubble(a.userData.mood, key, a.userData.cfg.emoji, a.userData.cfg.name);
    if (a.userData.health <= 0 && a.userData.alive) {
      a.userData.alive = false;
      toast(`💔 ${a.userData.cfg.emoji} ${a.userData.cfg.name} n'a pas survécu…`, 2400);
    }
  }

  // Update leaks: damage ship over time, and any player holding action
  // with a wrench nearby makes progress.
  for (let i = state.leaks.length - 1; i >= 0; i--) {
    const leak = state.leaks[i];
    animateLeak(leak, dt);
    if (leak.userData.progress >= 1) {
      state.world.ark.remove(leak);
      state.leaks.splice(i, 1);
      state.stats.leaksPatched++;
      toast("🔧 Fuite colmatée !");
    } else {
      state.ship = Math.max(0, state.ship - CONFIG.leaks.damagePerSecond * dt);
    }
  }

  // Course correction: drifts without captain; is stabilised while captain
  // holds action at helm.
  const captain = state.players.find((p) => p.role.id === "captain");
  const captAtHelm = captain && nearStation(captain, state.stations.captain);
  if (captAtHelm && captain.interactHold > 0) {
    state.course = Math.min(
      100,
      state.course + CONFIG.course.correctionPerSecond * dt,
    );
  } else {
    state.course = Math.max(
      0,
      state.course -
        CONFIG.course.driftPerSecondNoCaptain * (1 + state.stormFactor * 1.5) * dt,
    );
  }

  // Global mood: weighted blend of animal states.
  state.mood = computeMood(state);

  // Visual feedback for sail/flag based on speed + storm.
  animateArkAmbient(state, dt);

  // HUD.
  updateStats(state.ship, state.course, state.mood);
  updateTimer(timeLeft);

  // Animate stations: pulse if any player is near.
  for (const role of ROLES) {
    const st = state.stations[role.id];
    const near = state.players.some((p) => nearStation(p, st));
    animateStation(st, dt, near);
  }

  // Win / loss.
  if (state.time >= CONFIG.duration) finishGame(state, true);
  else if (state.ship <= 0) finishGame(state, false, "Le bateau a coulé !");
  else if (state.course <= 0) finishGame(state, false, "Le cap est perdu !");
  else if (state.mood <= 0) finishGame(state, false, "Les animaux se sont mutinés !");

  endInputFrame();
}

// --- Movement & interaction ---------------------------------------------

function movePlayer(p, input, dt) {
  const speed = CONFIG.player.speed;
  const dx = input.mx * speed * dt;
  const dz = -input.my * speed * dt;
  const pos = p.mesh.position;
  pos.x = clamp(pos.x + dx, DECK_BOUNDS.minX, DECK_BOUNDS.maxX);
  pos.z = clamp(pos.z + dz, DECK_BOUNDS.minZ, DECK_BOUNDS.maxZ);
  pos.y = DECK_Y;

  // Face movement.
  if (Math.abs(input.mx) + Math.abs(input.my) > 0.05) {
    const angle = Math.atan2(input.mx, -input.my);
    const cur = p.mesh.rotation.y;
    p.mesh.rotation.y = smoothAngle(cur, angle, 14 * dt);
  }
}

function smoothAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, t);
}

function resolveNearest(p, state) {
  const pos = p.mesh.position;
  let best = null;
  let bestDist = CONFIG.interaction.range;

  // Stations.
  for (const role of ROLES) {
    const st = state.stations[role.id];
    const d = horizontalDist(pos, st.position);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: "station", ref: st, role: role.id };
    }
  }

  // Animals (pen center approximation).
  for (const a of state.animals) {
    if (!a.userData.alive) continue;
    const d = horizontalDist(pos, a.position);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: "animal", ref: a };
    }
  }

  // Leaks.
  for (const leak of state.leaks) {
    const d = horizontalDist(pos, leak.position);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: "leak", ref: leak };
    }
  }

  p.nearest = best;
}

function handleInteraction(p, input, state, dt) {
  const near = p.nearest;
  p.interactHold = input.actionDown ? p.interactHold + dt : 0;

  // Captain's helm: holding action already tracked; course handled in main loop.
  if (
    p.role.id === "captain" &&
    near &&
    near.kind === "station" &&
    near.role === "captain"
  ) {
    return;
  }

  if (!input.actionPressed && !input.actionDown) return;

  if (input.actionPressed) {
    // Pick up item at own station.
    if (
      near &&
      near.kind === "station" &&
      near.role === p.role.id &&
      !p.carrying &&
      CARRY_BY_ROLE[p.role.id]
    ) {
      equip(p, CARRY_BY_ROLE[p.role.id]);
      return;
    }

    // Use item on animal (feed / heal).
    if (near && near.kind === "animal" && p.carrying) {
      const kind = p.carrying.userData.kind;
      const ud = near.ref.userData;
      if (kind === "food" && p.role.id === "cook" && ud.alive) {
        ud.hunger = Math.max(0, ud.hunger - 60);
        ud.beingFed = 1;
        state.stats.feedings++;
        consume(p);
        toast(`🍽️ ${ud.cfg.emoji} ${ud.cfg.name} est rassasié !`);
        return;
      }
      if (kind === "bandage" && p.role.id === "vet" && ud.alive) {
        ud.stress = Math.max(0, ud.stress - 55);
        ud.health = Math.min(100, ud.health + 25);
        ud.beingHealed = 1;
        state.stats.heals++;
        consume(p);
        toast(`💊 ${ud.cfg.emoji} ${ud.cfg.name} se sent mieux !`);
        return;
      }
    }
  }

  // Sailor patches leak by holding action with a wrench.
  if (
    near &&
    near.kind === "leak" &&
    p.role.id === "sailor" &&
    p.carrying &&
    p.carrying.userData.kind === "wrench" &&
    input.actionDown
  ) {
    near.ref.userData.progress += dt * 0.5; // 2s hold
    near.ref.userData.patchedBy = p.slotIndex;
    if (near.ref.userData.progress >= 1 && p.carrying) {
      consume(p);
    }
  }
}

function equip(p, kind) {
  const item = buildCarriable(kind);
  item.position.set(0, CONFIG.player.carryOffsetY, 0);
  p.mesh.add(item);
  p.carrying = item;
}

function consume(p) {
  if (!p.carrying) return;
  p.mesh.remove(p.carrying);
  p.carrying = null;
}

function updateHintFor(p) {
  const near = p.nearest;
  let hint = p.role.hint;
  if (p.isAI) {
    hint = "IA — " + p.role.label.toLowerCase();
  } else if (near) {
    if (near.kind === "station" && near.role === p.role.id && !p.carrying && CARRY_BY_ROLE[p.role.id]) {
      hint = "Appuie pour prendre ton outil";
    } else if (p.role.id === "captain" && near.kind === "station" && near.role === "captain") {
      hint = "Maintiens Action : garder le cap";
    } else if (near.kind === "animal" && p.carrying) {
      hint = p.role.id === "cook" ? "Appuie pour nourrir" : "Appuie pour soigner";
    } else if (near.kind === "leak" && p.role.id === "sailor") {
      hint = p.carrying ? "Maintiens pour colmater" : "Prends la clé d'abord";
    }
  }
  updatePlayerHint(p.slotIndex, hint);
}

// --- Events --------------------------------------------------------------

function spawnLeak(state) {
  const x = -8 + Math.random() * 20;
  const z = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 1.5);
  const pos = new THREE.Vector3(x, CONFIG.ark.deckY + 0.02, z);
  const leak = buildLeak(pos);
  state.world.ark.add(leak);
  state.leaks.push(leak);
  toast("💧 Fuite !", 1200);
}

function handleBite(state, animal, bite) {
  // Bite a random neighbor.
  const others = state.animals.filter((a) => a !== animal && a.userData.alive);
  if (!others.length) return;
  const target = others[Math.floor(Math.random() * others.length)];
  target.userData.health = Math.max(0, target.userData.health - bite.amount);
  animal.userData.stress = Math.max(0, animal.userData.stress - 25);
  toast(
    `${animal.userData.cfg.emoji} mord ${target.userData.cfg.emoji} !`,
    1400,
  );
}

function updateStormFactor(state) {
  const { start, end } = CONFIG.storm;
  const t = state.time;
  if (t < start - 20 || t > end + 10) {
    state.stormFactor = Math.max(0, state.stormFactor - 0.01);
    return;
  }
  if (t < start) {
    state.stormFactor = Math.min(1, state.stormFactor + 0.003);
  } else if (t < end - 20) {
    state.stormFactor = 1;
  } else if (t < end) {
    state.stormFactor = Math.max(0, state.stormFactor - 0.01);
  } else {
    state.stormFactor = Math.max(0, state.stormFactor - 0.02);
  }
  if (t >= start && t < start + 0.5) {
    toast("⛈️ Tempête en approche !", 2400);
  }
  if (t >= end && t < end + 0.5) {
    toast("🌤️ La tempête se dissipe.", 2000);
  }
}

function computeMood(state) {
  const alive = state.animals.filter((a) => a.userData.alive);
  if (!alive.length) return 0;
  let m = 0;
  for (const a of alive) {
    const ud = a.userData;
    const f = 100 - ud.hunger;
    const s = 100 - ud.stress;
    const h = ud.health;
    m +=
      CONFIG.mood.from.hunger * f +
      CONFIG.mood.from.stress * s +
      CONFIG.mood.from.health * h;
  }
  m /= alive.length;
  // Penalise missing animals.
  m *= alive.length / state.animals.length;
  return m;
}

function animateArkAmbient(state, dt) {
  const { sail, flag } = state.world.ark.userData;
  const wind = 0.6 + state.stormFactor * 1.2;
  if (sail) {
    sail.rotation.z = Math.sin(state.time * 1.1) * 0.05 * wind;
    sail.scale.x = 1 + Math.sin(state.time * 0.8) * 0.05 * wind;
  }
  if (flag) {
    flag.rotation.y = Math.sin(state.time * 2.2) * 0.35 * wind;
  }
  // Gentle ark rocking.
  state.world.ark.position.y =
    Math.sin(state.time * 0.8) * (0.08 + state.stormFactor * 0.6);
  state.world.ark.rotation.z =
    Math.sin(state.time * 0.55) * (0.01 + state.stormFactor * 0.06);
  state.world.ark.rotation.x =
    Math.sin(state.time * 0.41) * (0.008 + state.stormFactor * 0.04);
}

function finishGame(state, win, reason) {
  if (!state.running) return;
  state.running = false;
  state.won = win;
  const alive = state.animals.filter((a) => a.userData.alive).length;
  const avgHealth =
    state.animals.reduce((s, a) => s + Math.max(0, a.userData.health), 0) /
    state.animals.length;
  state.score = Math.round(
    alive * 500 + avgHealth * 5 + state.ship * 4 + state.stats.feedings * 30 +
      state.stats.leaksPatched * 60 + (win ? 1500 : 0),
  );
  if (reason) toast(reason, 2800);
  setTimeout(
    () =>
      showEnd(win, {
        animalsAlive: alive,
        animalsTotal: state.animals.length,
        avgHealth,
        ship: state.ship,
        leaksPatched: state.stats.leaksPatched,
        feedings: state.stats.feedings,
        score: state.score,
      }),
    900,
  );
}

// --- AI ------------------------------------------------------------------

// Deterministic but lively AI: picks the most urgent task for its role,
// walks there, and presses the action key at the right moment.
function aiInput(p, state, dt) {
  p.aiCooldown -= dt;
  if (p.aiCooldown <= 0) {
    p.aiGoal = pickAIGoal(p, state);
    p.aiCooldown = 0.4 + Math.random() * 0.4;
  }
  const goal = p.aiGoal;
  if (!goal) {
    return { mx: 0, my: 0, actionDown: false, actionPressed: false };
  }
  const pos = p.mesh.position;
  const to = goal.pos.clone().sub(pos);
  to.y = 0;
  const dist = to.length();
  if (dist > 0.01) to.normalize();

  const at = dist < 1.6;
  let actionDown = false;
  let actionPressed = false;
  if (at) {
    if (goal.type === "pickup" || goal.type === "use") {
      if (!p.aiActionTimer) p.aiActionTimer = 0;
      p.aiActionTimer += dt;
      if (p.aiActionTimer > 0.15) {
        actionPressed = true;
        p.aiActionTimer = 0;
      }
    }
    if (goal.type === "hold") {
      actionDown = true;
    }
  }
  return {
    mx: at ? 0 : to.x,
    my: at ? 0 : -to.z,
    actionDown,
    actionPressed,
  };
}

function pickAIGoal(p, state) {
  const station = state.stations[p.role.id];
  const needItem = CARRY_BY_ROLE[p.role.id];

  switch (p.role.id) {
    case "captain": {
      return { type: "hold", pos: station.position.clone().add(new THREE.Vector3(1.2, 0, 0)) };
    }
    case "cook":
    case "vet": {
      // If empty-handed, go to station. Else go to neediest animal.
      if (!p.carrying) {
        return { type: "pickup", pos: station.position.clone().add(new THREE.Vector3(1.2, 0, 0)) };
      }
      const target = neediestAnimal(state, p.role.id);
      if (!target) return null;
      return { type: "use", pos: target.position.clone() };
    }
    case "sailor": {
      if (!p.carrying) {
        const leak = closestLeak(state, p.mesh.position);
        if (!leak && state.leaks.length === 0)
          return { type: "hold", pos: station.position.clone().add(new THREE.Vector3(-1.2, 0, 0)) };
        return { type: "pickup", pos: station.position.clone().add(new THREE.Vector3(1.2, 0, 0)) };
      }
      const leak = closestLeak(state, p.mesh.position);
      if (leak) return { type: "hold", pos: leak.position.clone() };
      return { type: "hold", pos: station.position.clone() };
    }
  }
}

function neediestAnimal(state, roleId) {
  const alive = state.animals.filter((a) => a.userData.alive);
  if (!alive.length) return null;
  if (roleId === "cook") {
    alive.sort((a, b) => b.userData.hunger - a.userData.hunger);
    return alive[0].userData.hunger > 45 ? alive[0] : null;
  }
  if (roleId === "vet") {
    alive.sort(
      (a, b) =>
        b.userData.stress + (100 - b.userData.health) * 0.5 -
        (a.userData.stress + (100 - a.userData.health) * 0.5),
    );
    return alive[0].userData.stress > 45 || alive[0].userData.health < 80
      ? alive[0]
      : null;
  }
  return null;
}

function closestLeak(state, pos) {
  let best = null;
  let bestD = Infinity;
  for (const l of state.leaks) {
    const d = horizontalDist(pos, l.position);
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  return best;
}

// --- Helpers -------------------------------------------------------------

function horizontalDist(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

function nearStation(p, station) {
  return horizontalDist(p.mesh.position, station.position) < 1.8;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
