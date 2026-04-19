import * as THREE from "three";
import { CONFIG, ROLES } from "./config.js";

// Builds a cartoon character mesh: a colored capsule body, round head,
// colored hat matching the role, and a small role-emoji sprite floating above.

export function buildPlayer(slotIndex, role, isAI) {
  const group = new THREE.Group();
  group.name = "player-" + slotIndex;

  const color = new THREE.Color(role.threeColor);

  // Body (rounded capsule).
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    flatShading: true,
  });
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.45, 0.8, 6, 12),
    bodyMat,
  );
  body.position.y = 0.9;
  body.castShadow = true;
  group.add(body);

  // Head.
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffd7b4,
    roughness: 0.6,
    flatShading: true,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), headMat);
  head.position.y = 1.85;
  head.castShadow = true;
  group.add(head);

  // Eyes (small black spheres).
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.13, 1.92, 0.35);
  eyeR.position.set(0.13, 1.92, 0.35);
  group.add(eyeL, eyeR);

  // Hat: use different shapes per role for instant recognition.
  const hat = buildRoleHat(role);
  hat.position.y = 2.18;
  hat.castShadow = true;
  group.add(hat);

  // Marker ring at feet (colored disk) — helps identify your character
  // when the camera is high.
  const ringGeo = new THREE.RingGeometry(0.55, 0.75, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
    }),
  );
  ring.position.y = 0.03;
  group.add(ring);

  // Floating role emoji (sprite with canvas texture).
  const emoji = makeEmojiSprite(role.emoji, isAI);
  emoji.position.set(0, 2.9, 0);
  emoji.scale.setScalar(0.9);
  group.add(emoji);

  group.userData = {
    slotIndex,
    role,
    isAI,
    body,
    head,
    eyeL,
    eyeR,
    hat,
    ring,
    emoji,
    carrying: null,
    facing: new THREE.Vector3(0, 0, 1),
    speed: 0,
    bobPhase: Math.random() * Math.PI * 2,
  };

  return group;
}

function buildRoleHat(role) {
  const g = new THREE.Group();
  switch (role.id) {
    case "captain": {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.25, 20),
        new THREE.MeshStandardMaterial({ color: 0x1d3557 }),
      );
      cap.position.y = 0.13;
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20),
        new THREE.MeshStandardMaterial({ color: 0x1d3557 }),
      );
      brim.position.y = 0.0;
      brim.position.z = 0.05;
      const anchor = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.03, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0xffd43b }),
      );
      anchor.position.set(0, 0.13, 0.46);
      anchor.rotation.x = Math.PI / 2;
      g.add(cap, brim, anchor);
      break;
    }
    case "vet": {
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.5, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xff3333 }),
      );
      const cross2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.18, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xff3333 }),
      );
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.2, 20),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      g.add(band, cross, cross2);
      break;
    }
    case "cook": {
      const hat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.35, 0.55, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      hat.position.y = 0.25;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          flatShading: true,
        }),
      );
      puff.position.y = 0.55;
      g.add(hat, puff);
      break;
    }
    case "sailor": {
      const hat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.2, 20),
        new THREE.MeshStandardMaterial({ color: 0xffa94d }),
      );
      hat.position.y = 0.08;
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.05, 20),
        new THREE.MeshStandardMaterial({ color: 0x1864ab }),
      );
      stripe.position.y = 0.16;
      g.add(hat, stripe);
      break;
    }
  }
  return g;
}

function makeEmojiSprite(emoji, isAI = false) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = isAI ? "rgba(16, 24, 40, 0.65)" : "rgba(16, 24, 40, 0.85)";
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.font = "bold 72px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, size / 2, size / 2 + 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 10;
  return sprite;
}

// Build a floating carried item mesh (cube food / bandage / wrench).
export function buildCarriable(kind) {
  const g = new THREE.Group();
  switch (kind) {
    case "food": {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.4, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xfcc419, flatShading: true }),
      );
      const top = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.35, 10),
        new THREE.MeshStandardMaterial({ color: 0x8ce99a, flatShading: true }),
      );
      top.position.y = 0.38;
      g.add(base, top);
      break;
    }
    case "bandage": {
      const roll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.4, 18),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      roll.rotation.z = Math.PI / 2;
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.07, 0.07),
        new THREE.MeshStandardMaterial({ color: 0xff3b3b }),
      );
      const cross2 = cross.clone();
      cross2.rotation.x = Math.PI / 2;
      g.add(roll, cross, cross2);
      break;
    }
    case "wrench": {
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.1, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xcfd4dc }),
      );
      const head = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.06, 8, 12, Math.PI * 1.4),
        new THREE.MeshStandardMaterial({ color: 0xcfd4dc }),
      );
      head.position.x = 0.35;
      head.rotation.z = Math.PI / 2;
      g.add(handle, head);
      break;
    }
  }
  g.userData.kind = kind;
  return g;
}

// Animate the character: bob while moving, face the movement direction.
export function animatePlayer(player, dt, moving) {
  const ud = player.userData;
  ud.bobPhase += dt * (moving ? 10 : 3);
  const bob = Math.sin(ud.bobPhase) * (moving ? 0.06 : 0.015);
  ud.body.position.y = 0.9 + bob;
  ud.head.position.y = 1.85 + bob;
  ud.eyeL.position.y = 1.92 + bob;
  ud.eyeR.position.y = 1.92 + bob;
  ud.hat.position.y = 2.18 + bob;

  // Emoji gently floats.
  ud.emoji.position.y = 2.9 + Math.sin(ud.bobPhase * 0.4) * 0.05;

  // Carried item.
  if (ud.carrying) {
    ud.carrying.position.y = CONFIG.player.carryOffsetY + bob;
    ud.carrying.rotation.y += dt * 2.5;
  }
}
