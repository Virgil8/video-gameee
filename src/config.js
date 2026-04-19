// Game-wide constants and role / input definitions.

export const CONFIG = {
  duration: 6 * 60,
  storm: { start: 170, end: 245 },
  ark: { length: 34, width: 14, deckY: 1.2 },
  player: { speed: 7, radius: 0.55, carryOffsetY: 1.6 },
  interaction: { range: 2.1 },
  animals: {
    hungerRate: 0.07,
    stressFromHunger: 0.6,
    stressDecay: 0.04,
    biteStressThreshold: 78,
    biteDamage: 12,
  },
  leaks: {
    spawnMinCalm: 35,
    spawnMaxCalm: 55,
    spawnMinStorm: 9,
    spawnMaxStorm: 16,
    damagePerSecond: 3.5,
  },
  course: {
    driftPerSecondNoCaptain: 10,
    correctionPerSecond: 16,
    maxSteerPerSecond: 60,
  },
  mood: {
    from: { hunger: 0.35, stress: 0.45, health: 0.2 },
  },
};

// Role descriptors: id, label, color (three.js hex), css color, emoji, hint.
export const ROLES = [
  {
    id: "captain",
    label: "Capitaine",
    emoji: "🧭",
    threeColor: 0xff8787,
    cssColor: "#ff8787",
    hint: "Tenez la barre pour garder le cap",
  },
  {
    id: "vet",
    label: "Vétérinaire",
    emoji: "🩺",
    threeColor: 0x63e6be,
    cssColor: "#63e6be",
    hint: "Calmez les animaux agités",
  },
  {
    id: "cook",
    label: "Cuisinier",
    emoji: "🍲",
    threeColor: 0xffd43b,
    cssColor: "#ffd43b",
    hint: "Nourrissez les animaux affamés",
  },
  {
    id: "sailor",
    label: "Matelot",
    emoji: "🔧",
    threeColor: 0x74c0fc,
    cssColor: "#74c0fc",
    hint: "Colmatez les fuites d'eau",
  },
];

// Each slot lists movement + action codes. We register multiple codes per
// direction so the game works on both AZERTY and QWERTY without a toggle.
export const PLAYER_KEYS = [
  {
    move: {
      up: ["KeyW", "KeyZ"],
      down: ["KeyS"],
      left: ["KeyA", "KeyQ"],
      right: ["KeyD"],
    },
    action: ["Space"],
  },
  {
    move: {
      up: ["ArrowUp"],
      down: ["ArrowDown"],
      left: ["ArrowLeft"],
      right: ["ArrowRight"],
    },
    action: ["Enter", "ShiftRight"],
  },
  {
    move: {
      up: ["KeyI"],
      down: ["KeyK"],
      left: ["KeyJ"],
      right: ["KeyL"],
    },
    action: ["KeyO", "KeyU"],
  },
  {
    move: {
      up: ["Numpad8"],
      down: ["Numpad5", "Numpad2"],
      left: ["Numpad4"],
      right: ["Numpad6"],
    },
    action: ["Numpad0", "NumpadEnter"],
  },
];

// Four named animals with personalities. Emoji is shown in the mood bubble.
export const ANIMALS = [
  {
    id: "elephant",
    name: "Babar",
    emoji: "🐘",
    color: 0xadb5bd,
    hungerRateMul: 0.7,
    size: 1.4,
  },
  {
    id: "lion",
    name: "Léo",
    emoji: "🦁",
    color: 0xffc078,
    hungerRateMul: 1.4,
    size: 1.1,
  },
  {
    id: "monkey",
    name: "Kiki",
    emoji: "🐵",
    color: 0x8e5a3a,
    hungerRateMul: 1.1,
    size: 0.9,
  },
  {
    id: "penguin",
    name: "Pip",
    emoji: "🐧",
    color: 0x2b2b2b,
    hungerRateMul: 0.9,
    size: 0.8,
  },
];
