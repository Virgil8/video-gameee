import * as THREE from "three";
import { CONFIG } from "./config.js";

// Builds the static world: sky, sun, ocean, and a cartoon ark.
// Exposes update hooks used by the game loop (e.g. ocean waves, storm).

export function createWorld(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87c7ff);
  scene.fog = new THREE.Fog(0x87c7ff, 80, 220);

  // --- Lights ---
  const sun = new THREE.DirectionalLight(0xfff2c9, 1.5);
  sun.position.set(-18, 35, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 120;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xbfe2ff, 0x274a6b, 0.55);
  scene.add(hemi);

  const fill = new THREE.DirectionalLight(0xaad4ff, 0.4);
  fill.position.set(14, 20, -10);
  scene.add(fill);

  // --- Sky dome (gradient via big sphere backface) ---
  const skyGeo = new THREE.SphereGeometry(300, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x4ea1ff) },
      bottomColor: { value: new THREE.Color(0xffe3b0) },
      offset: { value: 33 },
      exponent: { value: 0.7 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorldPos = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos + vec3(0.0, offset, 0.0)).y;
        float t = max(pow(max(h, 0.0), exponent), 0.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // --- Clouds (simple sprites) ---
  const cloudGroup = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const c = makeCloud();
    c.position.set(
      (Math.random() - 0.5) * 300,
      25 + Math.random() * 30,
      (Math.random() - 0.5) * 300,
    );
    cloudGroup.add(c);
  }
  scene.add(cloudGroup);

  // --- Ocean ---
  const oceanSeg = 96;
  const oceanGeo = new THREE.PlaneGeometry(600, 600, oceanSeg, oceanSeg);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x3aa0d8,
    roughness: 0.55,
    metalness: 0.0,
    flatShading: true,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.receiveShadow = true;
  scene.add(ocean);

  // Store base Y so we can animate vertices each frame.
  const basePositions = oceanGeo.attributes.position.array.slice();

  // --- Ark root ---
  const ark = buildArk();
  scene.add(ark);

  return {
    scene,
    ark,
    sky: skyMat,
    ocean,
    oceanGeo,
    basePositions,
    sun,
    hemi,
    fill,
    cloudGroup,
    stormIntensity: 0,
  };
}

// Creates a big stylised wooden boat. All procedural, no assets.
function buildArk() {
  const ark = new THREE.Group();
  ark.name = "ark";

  const { length: L, width: W } = CONFIG.ark;

  // Hull: tapered box formed by a BufferGeometry.
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-L / 2 + 2, -W / 2);
  hullShape.lineTo(L / 2 - 3, -W / 2 + 0.6);
  hullShape.quadraticCurveTo(L / 2 + 2, 0, L / 2 - 3, W / 2 - 0.6);
  hullShape.lineTo(-L / 2 + 2, W / 2);
  hullShape.quadraticCurveTo(-L / 2 - 1.2, 0, -L / 2 + 2, -W / 2);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.35,
    bevelThickness: 0.35,
    curveSegments: 10,
  });
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.translate(0, -2.2, 0);
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x8a5a3b,
    roughness: 0.85,
    flatShading: true,
  });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.receiveShadow = true;
  hull.castShadow = true;
  ark.add(hull);

  // Lower hull band (a darker stripe)
  const bandGeo = new THREE.BoxGeometry(L - 1, 0.6, W + 0.3);
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a24,
    roughness: 0.9,
  });
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.position.y = -1.5;
  band.castShadow = true;
  band.receiveShadow = true;
  ark.add(band);

  // Deck: flat light-wood plane.
  const deckGeo = new THREE.BoxGeometry(L - 3, 0.3, W - 1.2);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xe0b27a,
    roughness: 0.8,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = CONFIG.ark.deckY;
  deck.receiveShadow = true;
  ark.add(deck);

  // Deck planks (dark lines) drawn as thin boxes.
  for (let i = 1; i < 8; i++) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(L - 3.1, 0.34, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x9a7446, roughness: 1 }),
    );
    plank.position.set(0, CONFIG.ark.deckY + 0.01, -W / 2 + 1 + i * ((W - 2) / 8));
    ark.add(plank);
  }

  // Railings around the deck.
  const railMat = new THREE.MeshStandardMaterial({ color: 0x6d452b });
  const railSize = 0.25;
  const rails = [
    [L - 3.2, railSize, railSize, 0, CONFIG.ark.deckY + 0.9, -W / 2 + 0.6],
    [L - 3.2, railSize, railSize, 0, CONFIG.ark.deckY + 0.9, W / 2 - 0.6],
    [railSize, railSize, W - 1.2, -L / 2 + 1.7, CONFIG.ark.deckY + 0.9, 0],
    [railSize, railSize, W - 1.2, L / 2 - 1.7, CONFIG.ark.deckY + 0.9, 0],
  ];
  for (const [w, h, d, x, y, z] of rails) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), railMat);
    rail.position.set(x, y, z);
    ark.add(rail);
  }

  // Rail posts.
  for (let i = 0; i <= 10; i++) {
    const tx = -L / 2 + 2 + i * ((L - 4) / 10);
    for (const tz of [-W / 2 + 0.6, W / 2 - 0.6]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 1.05, 0.28),
        railMat,
      );
      post.position.set(tx, CONFIG.ark.deckY + 0.5, tz);
      ark.add(post);
    }
  }

  // Cabin at the stern (for the helm area).
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.6, W - 2),
    new THREE.MeshStandardMaterial({ color: 0xc87a48, roughness: 0.9 }),
  );
  cabin.position.set(-L / 2 + 3.5, CONFIG.ark.deckY + 1.45, 0);
  cabin.castShadow = true;
  ark.add(cabin);

  // Cabin roof.
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.3, W - 1.6),
    new THREE.MeshStandardMaterial({ color: 0x7d3e2f, roughness: 0.9 }),
  );
  roof.position.set(-L / 2 + 3.5, CONFIG.ark.deckY + 2.75, 0);
  ark.add(roof);

  // Mast + sail at the center.
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.28, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x7a5434 }),
  );
  mast.position.set(2, CONFIG.ark.deckY + 5, 0);
  mast.castShadow = true;
  ark.add(mast);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.quadraticCurveTo(3.5, 3, 0, 6);
  sailShape.lineTo(0, 0);
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfffbe6,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.position.set(2.1, CONFIG.ark.deckY + 2.5, 0);
  sail.rotation.y = Math.PI / 2;
  sail.castShadow = true;
  sail.name = "sail";
  ark.add(sail);

  // Small flag at the top of the mast.
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0xff6b6b,
      side: THREE.DoubleSide,
    }),
  );
  flag.position.set(2.75, CONFIG.ark.deckY + 9.5, 0);
  flag.name = "flag";
  ark.add(flag);

  ark.userData.sail = sail;
  ark.userData.flag = flag;
  return ark;
}

function makeCloud() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    flatShading: true,
  });
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const s = 2 + Math.random() * 3;
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(s, 0),
      mat,
    );
    puff.position.set(
      i * (1.3 + Math.random() * 0.7) - n * 0.6,
      Math.random() * 0.6,
      Math.random() * 0.6,
    );
    g.add(puff);
  }
  g.scale.setScalar(0.9 + Math.random() * 0.6);
  return g;
}

// Animate ocean vertices with stacked sine waves. Storm factor boosts amplitude.
export function updateOcean(world, time, storm) {
  const positions = world.oceanGeo.attributes.position.array;
  const base = world.basePositions;
  const amp = 0.18 + storm * 1.4;
  const freq1 = 0.12;
  const freq2 = 0.19;
  for (let i = 0; i < positions.length; i += 3) {
    const x = base[i];
    const z = base[i + 2];
    const y =
      Math.sin(x * freq1 + time * 0.9) * amp +
      Math.cos(z * freq2 + time * 1.3) * amp * 0.7 +
      Math.sin((x + z) * 0.07 + time * 0.5) * amp * 0.4;
    positions[i + 1] = y;
  }
  world.oceanGeo.attributes.position.needsUpdate = true;
  world.oceanGeo.computeVertexNormals();
}

// Shift sky + fog colors toward stormy grey based on storm intensity (0..1).
export function updateWeather(world, storm) {
  const calmTop = new THREE.Color(0x4ea1ff);
  const calmBot = new THREE.Color(0xffe3b0);
  const stormTop = new THREE.Color(0x2a3446);
  const stormBot = new THREE.Color(0x586578);
  world.sky.uniforms.topColor.value.copy(calmTop).lerp(stormTop, storm);
  world.sky.uniforms.bottomColor.value.copy(calmBot).lerp(stormBot, storm);
  world.scene.background = new THREE.Color().copy(calmTop).lerp(stormTop, storm * 0.8);
  world.scene.fog.color.copy(world.scene.background);
  world.sun.intensity = 1.5 - storm * 1.0;
  world.hemi.intensity = 0.55 - storm * 0.15;
}
