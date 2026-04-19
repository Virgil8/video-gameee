import * as THREE from "three";

// Stations are the player hubs on the deck. Each is a procedural mesh
// with a floating emoji tag and a "glow ring" that pulses when a player is near.

export function buildStation(kind, position, emoji, color) {
  const group = new THREE.Group();
  group.position.copy(position);
  group.name = "station-" + kind;

  switch (kind) {
    case "helm":
      group.add(...buildHelm(color));
      break;
    case "kitchen":
      group.add(...buildKitchen(color));
      break;
    case "vet":
      group.add(...buildVet(color));
      break;
    case "toolshed":
      group.add(...buildToolshed(color));
      break;
  }

  // Glow ring on the floor.
  const ringGeo = new THREE.RingGeometry(1.1, 1.35, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.35,
    }),
  );
  ring.position.y = 0.02;
  group.add(ring);

  // Emoji tag floating above.
  const sprite = makeLabel(emoji, color);
  sprite.position.y = 2.6;
  group.add(sprite);

  group.userData = {
    kind,
    ring,
    label: sprite,
    pulse: Math.random() * Math.PI * 2,
  };
  return group;
}

function buildHelm(color) {
  const parts = [];
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.6, 0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x6d452b }),
  );
  base.position.y = 0.25;
  base.castShadow = true;
  parts.push(base);

  const wheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.08, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x8a5a3b, flatShading: true }),
  );
  wheel.position.y = 1.1;
  wheel.rotation.y = Math.PI / 2;
  wheel.castShadow = true;
  parts.push(wheel);

  // Spokes.
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.2, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x8a5a3b }),
    );
    spoke.position.y = 1.1;
    spoke.rotation.z = (i / 6) * Math.PI * 2;
    parts.push(spoke);
  }

  return parts;
}

function buildKitchen(color) {
  const parts = [];
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.9, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x9a7446 }),
  );
  counter.position.y = 0.45;
  counter.castShadow = true;
  counter.receiveShadow = true;
  parts.push(counter);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.42, 0.4, 18),
    new THREE.MeshStandardMaterial({ color: 0x4a4a55 }),
  );
  pot.position.set(0.3, 1.15, 0);
  pot.castShadow = true;
  parts.push(pot);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18),
    new THREE.MeshStandardMaterial({ color: 0x26262e }),
  );
  lid.position.set(0.3, 1.4, 0);
  parts.push(lid);

  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfcc419 }),
  );
  handle.position.set(0.3, 1.48, 0);
  parts.push(handle);

  const cuttingBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.06, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf0c46a }),
  );
  cuttingBoard.position.set(-0.5, 0.93, 0);
  parts.push(cuttingBoard);

  return parts;
}

function buildVet(color) {
  const parts = [];
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.8, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  table.position.y = 0.4;
  table.castShadow = true;
  parts.push(table);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.05, 1.02),
    new THREE.MeshStandardMaterial({ color: 0xff3b3b }),
  );
  stripe.position.y = 0.82;
  parts.push(stripe);

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.4, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xffe3e3 }),
  );
  crate.position.set(-0.4, 1.0, 0);
  parts.push(crate);

  const cross1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.1, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xff3b3b }),
  );
  cross1.position.set(-0.4, 1.0, 0.22);
  parts.push(cross1);
  const cross2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.45, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xff3b3b }),
  );
  cross2.position.set(-0.4, 1.0, 0.22);
  parts.push(cross2);

  return parts;
}

function buildToolshed(color) {
  const parts = [];
  const shed = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.4, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xffa94d }),
  );
  shed.position.y = 0.7;
  shed.castShadow = true;
  parts.push(shed);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 0.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x1864ab }),
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.7;
  parts.push(roof);

  // Wrench leaning out.
  const wrench = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.9, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xcfd4dc }),
  );
  wrench.position.set(0.5, 0.5, 0.55);
  wrench.rotation.z = Math.PI / 8;
  parts.push(wrench);

  return parts;
}

function makeLabel(emoji, color) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const c = new THREE.Color(color);
  ctx.fillStyle = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, 0.85)`;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.font = "bold 72px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, size / 2, size / 2 + 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(1.0);
  sprite.renderOrder = 10;
  return sprite;
}

// Pulse the glow ring so the station "breathes" visibly.
export function animateStation(station, dt, nearAny) {
  const ud = station.userData;
  ud.pulse += dt * (nearAny ? 6 : 2);
  const s = 1 + Math.sin(ud.pulse) * (nearAny ? 0.18 : 0.08);
  ud.ring.scale.set(s, 1, s);
  ud.ring.material.opacity = (nearAny ? 0.65 : 0.3) + Math.sin(ud.pulse) * 0.08;
}

// Build a "leak": a little hole with animated water gushing out.
export function buildLeak(position) {
  const g = new THREE.Group();
  g.position.copy(position);

  // Hole.
  const hole = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, 20),
    new THREE.MeshStandardMaterial({ color: 0x111111 }),
  );
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.02;
  g.add(hole);

  // Gushing water (cone).
  const spout = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.4, 10, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x74c0fc,
      transparent: true,
      opacity: 0.75,
      roughness: 0.3,
    }),
  );
  spout.position.y = 0.8;
  spout.rotation.y = Math.random() * Math.PI;
  g.add(spout);

  // Droplets.
  const droplets = [];
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xa5d8ff,
    roughness: 0.3,
  });
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), dropMat);
    d.userData = {
      vx: (Math.random() - 0.5) * 1.8,
      vy: 1 + Math.random() * 2,
      vz: (Math.random() - 0.5) * 1.8,
      age: Math.random() * 1,
    };
    g.add(d);
    droplets.push(d);
  }

  // Warning bubble above.
  const warn = makeLabel("💧", 0xff3b3b);
  warn.position.y = 2.2;
  warn.scale.setScalar(0.8);
  g.add(warn);

  g.userData = {
    spout,
    droplets,
    progress: 0, // 0..1 patching progress
    patchedBy: null,
  };
  return g;
}

export function animateLeak(leak, dt) {
  const ud = leak.userData;
  ud.spout.rotation.y += dt * 4;
  for (const d of ud.droplets) {
    d.userData.age += dt;
    d.position.x += d.userData.vx * dt;
    d.position.z += d.userData.vz * dt;
    d.position.y += d.userData.vy * dt;
    d.userData.vy -= 7 * dt;
    if (d.position.y < -0.5 || d.userData.age > 1.2) {
      d.position.set(0, 0.6, 0);
      d.userData.vx = (Math.random() - 0.5) * 2.2;
      d.userData.vy = 2 + Math.random() * 1.5;
      d.userData.vz = (Math.random() - 0.5) * 2.2;
      d.userData.age = 0;
    }
  }
}
