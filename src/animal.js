import * as THREE from "three";
import { ANIMALS, CONFIG } from "./config.js";

// Simple low-poly animals. We build them procedurally for a cartoon look.
// Each animal has: pen position, hunger (0..100), stress (0..100), health (0..100).

export function buildAnimal(cfg, penPos) {
  const group = new THREE.Group();
  group.name = "animal-" + cfg.id;
  group.position.copy(penPos);

  // The pen: wooden square.
  const pen = buildPen(cfg);
  pen.position.y = 0;
  group.add(pen);

  // The creature (always built on a sub-group so we can scale / bob it).
  const body = buildCreature(cfg);
  body.position.y = 0.6;
  group.add(body);

  // Mood bubble above.
  const mood = buildMoodBubble(cfg);
  mood.position.set(0, 2.7, 0);
  group.add(mood);

  group.userData = {
    cfg,
    body,
    mood,
    hunger: 10 + Math.random() * 20,
    stress: 0,
    health: 100,
    beingFed: 0,
    beingHealed: 0,
    bob: Math.random() * Math.PI * 2,
    alive: true,
  };

  return group;
}

function buildPen(cfg) {
  const g = new THREE.Group();
  // Floor (hay).
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.06, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xf0c46a, roughness: 1 }),
  );
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  g.add(floor);

  // Corner posts.
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6d452b });
  const pH = 1.1;
  for (const [x, z] of [
    [-1.55, -1.55],
    [1.55, -1.55],
    [-1.55, 1.55],
    [1.55, 1.55],
  ]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, pH, 0.15),
      postMat,
    );
    post.position.set(x, pH / 2 + 0.06, z);
    post.castShadow = true;
    g.add(post);
  }

  // Rails around pen.
  const railMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3b });
  for (const side of [-1, 1]) {
    const r1 = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.08, 0.12),
      railMat,
    );
    r1.position.set(0, 0.9, side * 1.55);
    g.add(r1);
    const r2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.08, 3.2),
      railMat,
    );
    r2.position.set(side * 1.55, 0.9, 0);
    g.add(r2);
  }

  return g;
}

function buildCreature(cfg) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: cfg.color,
    roughness: 0.7,
    flatShading: true,
  });

  switch (cfg.id) {
    case "elephant": {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 14, 10),
        mat,
      );
      body.scale.set(1.15, 0.95, 1.4);
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), mat);
      head.position.set(0, 0.25, 1.0);
      head.castShadow = true;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 1.0, 10),
        mat,
      );
      trunk.rotation.x = Math.PI / 3;
      trunk.position.set(0, 0.0, 1.7);
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), mat);
      earL.scale.set(1.1, 1.3, 0.15);
      earL.position.set(-0.6, 0.45, 0.9);
      const earR = earL.clone();
      earR.position.x = 0.6;
      g.add(body, head, trunk, earL, earR);
      break;
    }
    case "lion": {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 14, 10),
        mat,
      );
      body.scale.set(1.1, 0.9, 1.4);
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), mat);
      head.position.set(0, 0.2, 0.8);
      head.castShadow = true;
      const maneMat = new THREE.MeshStandardMaterial({
        color: 0x8b4a1f,
        flatShading: true,
      });
      const mane = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 0), maneMat);
      mane.position.copy(head.position);
      mane.position.z -= 0.1;
      mane.scale.setScalar(1.05);
      const tail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6),
        mat,
      );
      tail.position.set(0, 0.3, -0.9);
      tail.rotation.x = Math.PI / 3;
      g.add(body, mane, head, tail);
      break;
    }
    case "monkey": {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 12, 10),
        mat,
      );
      body.scale.set(1, 1.05, 1);
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mat);
      head.position.y = 0.85;
      head.castShadow = true;
      const faceMat = new THREE.MeshStandardMaterial({ color: 0xe6c49a });
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), faceMat);
      face.position.set(0, 0.8, 0.25);
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mat);
      earL.position.set(-0.42, 0.9, 0);
      const earR = earL.clone();
      earR.position.x = 0.42;
      const tail = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.06, 8, 12, Math.PI),
        mat,
      );
      tail.position.set(-0.4, 0.2, -0.4);
      tail.rotation.y = Math.PI / 2;
      g.add(body, head, face, earL, earR, tail);
      break;
    }
    case "penguin": {
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.4, 0.55, 6, 10),
        mat,
      );
      body.castShadow = true;
      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      belly.scale.set(0.9, 1.2, 0.3);
      belly.position.set(0, 0.05, 0.3);
      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xffa94d }),
      );
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.6, 0.36);
      g.add(body, belly, beak);
      break;
    }
  }

  g.scale.setScalar(cfg.size);
  return g;
}

function buildMoodBubble(cfg) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(1.2);
  sprite.renderOrder = 10;
  sprite.userData = { canvas, tex, cfg, lastKey: "" };
  return sprite;
}

// Redraw the mood bubble canvas with the current emoji + small name tag.
export function updateMoodBubble(moodSprite, moodKey, animalEmoji, animalName) {
  if (moodSprite.userData.lastKey === moodKey) return;
  moodSprite.userData.lastKey = moodKey;
  const { canvas, tex } = moodSprite.userData;
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);

  const moodColors = {
    happy: "rgba(64, 192, 87, 0.92)",
    ok: "rgba(34, 139, 230, 0.9)",
    hungry: "rgba(250, 176, 5, 0.92)",
    angry: "rgba(224, 49, 49, 0.95)",
    hurt: "rgba(145, 46, 46, 0.95)",
  };
  const moodEmoji = {
    happy: "😊",
    ok: "🙂",
    hungry: "😫",
    angry: "😡",
    hurt: "🤕",
  };

  // Bubble.
  ctx.fillStyle = moodColors[moodKey] || "rgba(0,0,0,0.85)";
  ctx.beginPath();
  ctx.arc(size / 2, size / 2 - 6, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Mood emoji.
  ctx.font = "64px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(moodEmoji[moodKey] || "🙂", size / 2, size / 2 - 4);

  // Name + animal emoji below.
  ctx.fillStyle = "rgba(10, 18, 32, 0.8)";
  const tw = 100;
  const th = 24;
  roundRect(ctx, size / 2 - tw / 2, size - 30, tw, th, 6);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 16px system-ui";
  ctx.fillText(`${animalEmoji} ${animalName}`, size / 2, size - 16);

  tex.needsUpdate = true;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Tick an animal: hunger / stress / health dynamics.
// Returns a "bite event" if the animal snaps at a neighbor.
export function tickAnimal(animal, dt, stormFactor) {
  const ud = animal.userData;
  if (!ud.alive) return null;

  // Hunger rises; feeding lowers it.
  const hungerMul = ud.cfg.hungerRateMul;
  ud.hunger = clamp(
    ud.hunger + CONFIG.animals.hungerRate * hungerMul * dt * 100 - ud.beingFed * dt * 80,
    0,
    100,
  );

  // Stress rises with hunger and during storms, decays when calm.
  const stressGain =
    CONFIG.animals.stressFromHunger * (ud.hunger / 100) * dt * 10 +
    stormFactor * dt * 6;
  ud.stress = clamp(
    ud.stress + stressGain - ud.beingHealed * dt * 50 - CONFIG.animals.stressDecay * dt * 10,
    0,
    100,
  );

  // Severe hunger slowly damages health.
  if (ud.hunger > 90) ud.health = Math.max(0, ud.health - dt * 3);

  // Bite event.
  let bite = null;
  if (ud.stress >= CONFIG.animals.biteStressThreshold && Math.random() < dt * 0.4) {
    bite = { amount: CONFIG.animals.biteDamage };
  }

  // Reset interaction flags — they're set each frame by players.
  ud.beingFed = 0;
  ud.beingHealed = 0;

  // Wobble body based on stress.
  const bobSpeed = 1 + ud.stress / 50;
  ud.bob += dt * bobSpeed;
  animal.userData.body.position.y = 0.6 + Math.sin(ud.bob) * (0.03 + ud.stress / 800);
  animal.userData.body.rotation.z = Math.sin(ud.bob * 1.3) * (0.02 + ud.stress / 1000);

  return bite;
}

export function moodKey(animalUd) {
  if (animalUd.health < 40) return "hurt";
  if (animalUd.stress > 70) return "angry";
  if (animalUd.hunger > 70) return "hungry";
  if (animalUd.hunger < 35 && animalUd.stress < 25) return "happy";
  return "ok";
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
