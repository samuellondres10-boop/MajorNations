import * as THREE from 'three';
import {
  LEMANS_CENTERLINE,
  LEMANS_CORNERS,
  LEMANS_DIRECTION_ARROWS,
  LEMANS_PIT_LANE,
  RibbonGeometryData,
  TrackPoint2D,
  computeTrackRibbon,
} from '../data/lemansTrack';

export interface CornerPinVisual {
  id: string;
  group: THREE.Group;
  beacon: THREE.Mesh;
  beaconMaterial: THREE.MeshStandardMaterial;
  halo: THREE.Mesh;
  haloMaterial: THREE.MeshBasicMaterial;
  stem: THREE.Mesh;
  anchorWorld: THREE.Vector3;
  proxy: THREE.Mesh;
}

export interface LeMansSceneBundle {
  trackRoot: THREE.Group;
  cornerPins: Map<string, CornerPinVisual>;
  interactables: THREE.Object3D[];
  dispose: () => void;
}

function createGroundGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural minor grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.028)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Subtle major gold-tinted telemetry line
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.11)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

  // Small gold intersection ticks
  ctx.fillStyle = 'rgba(232, 202, 110, 0.28)';
  ctx.fillRect(0, 0, 5, 1.5);
  ctx.fillRect(0, 0, 1.5, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAsphaltTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 256;

  // Color map
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#1d1e24';
  cCtx.fillRect(0, 0, w, h);

  // Subtle darker racing rubber groove along center
  const grad = cCtx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#23242b');
  grad.addColorStop(0.18, '#191a20');
  grad.addColorStop(0.5, '#15161b');
  grad.addColorStop(0.82, '#191a20');
  grad.addColorStop(1, '#23242b');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, w, h);

  // Subtle deterministic tarmac aggregate speckles
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    const x = Math.floor(nextRand() * w);
    const y = Math.floor(nextRand() * h);
    const bright = nextRand() > 0.5 ? 46 : 16;
    cCtx.fillStyle = `rgba(${bright},${bright},${bright + 4},0.28)`;
    cCtx.fillRect(x, y, 2, 2);
  }

  // Crisp gold-ivory edge track limit pinstripes
  cCtx.fillStyle = 'rgba(232, 202, 110, 0.72)';
  cCtx.fillRect(10, 0, 5, h);
  cCtx.fillRect(w - 15, 0, 5, h);

  // Subtle dashed racing centerline
  cCtx.fillStyle = 'rgba(212, 175, 55, 0.22)';
  for (let y = 12; y < h; y += 64) {
    cCtx.fillRect(w / 2 - 2, y, 4, 28);
  }

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.ClampToEdgeWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  // Grayscale bump map (linear space)
  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    const x = Math.floor(nextRand() * w);
    const y = Math.floor(nextRand() * h);
    const v = Math.floor(96 + nextRand() * 64);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

function createCheckeredTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const cols = 8;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f3ef' : '#09090b';
      ctx.fillRect(c * cw, r * ch, cw, ch);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function ribbonToBufferGeometry(data: RibbonGeometryData): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

function buildRailTubeGeometry(
  edge: readonly TrackPoint2D[],
  y: number,
  radius: number
): THREE.TubeGeometry {
  const vectors = edge.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vectors, true, 'centripetal', 0.25);
  return new THREE.TubeGeometry(curve, 320, radius, 6, true);
}

function getCenterlineTangentAngle(index: number): number {
  const n = LEMANS_CENTERLINE.length;
  const prev = LEMANS_CENTERLINE[(index - 1 + n) % n];
  const next = LEMANS_CENTERLINE[(index + 1) % n];
  return Math.atan2(next[0] - prev[0], next[1] - prev[1]);
}

function createStartFinishGantry(
  goldMat: THREE.Material,
  darkSteelMat: THREE.Material,
  emissiveGoldMat: THREE.Material,
  geometriesToDispose: THREE.BufferGeometry[]
): THREE.Group {
  const gantry = new THREE.Group();
  const [sx, sz] = LEMANS_CENTERLINE[0];
  gantry.position.set(sx, 0.24, sz);
  gantry.rotation.y = getCenterlineTangentAngle(0);

  const spanHalf = 0.56;
  const height = 0.88;

  const baseGeo = new THREE.BoxGeometry(0.14, 0.08, 0.24);
  const pillarGeo = new THREE.BoxGeometry(0.08, height, 0.14);
  const beamGeo = new THREE.BoxGeometry(spanHalf * 2 + 0.16, 0.16, 0.22);
  const goldTrimGeo = new THREE.BoxGeometry(spanHalf * 2 + 0.18, 0.045, 0.24);
  const lightPodGeo = new THREE.BoxGeometry(0.08, 0.045, 0.05);
  geometriesToDispose.push(baseGeo, pillarGeo, beamGeo, goldTrimGeo, lightPodGeo);

  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(baseGeo, darkSteelMat);
    base.position.set(side * spanHalf, 0.04, 0);
    gantry.add(base);

    const pillar = new THREE.Mesh(pillarGeo, darkSteelMat);
    pillar.position.set(side * spanHalf, height * 0.5, 0);
    pillar.castShadow = true;
    gantry.add(pillar);
  }

  const beam = new THREE.Mesh(beamGeo, darkSteelMat);
  beam.position.set(0, height + 0.04, 0);
  beam.castShadow = true;
  gantry.add(beam);

  const goldTrim = new THREE.Mesh(goldTrimGeo, goldMat);
  goldTrim.position.set(0, height + 0.13, 0);
  gantry.add(goldTrim);

  for (let i = -2; i <= 2; i++) {
    const pod = new THREE.Mesh(lightPodGeo, emissiveGoldMat);
    pod.position.set(i * 0.16, height - 0.04, 0.11);
    gantry.add(pod);
  }

  return gantry;
}

function createDunlopBridge(
  goldMat: THREE.Material,
  darkCarbonMat: THREE.Material,
  geometriesToDispose: THREE.BufferGeometry[]
): THREE.Group {
  const bridge = new THREE.Group();
  const [dx, dz] = LEMANS_CENTERLINE[12];
  bridge.position.set(dx, 0.24, dz);
  bridge.rotation.y = getCenterlineTangentAngle(12);

  const archRadius = 0.64;

  // Dual concrete/graphite abutments grounded flush
  const abutmentGeo = new THREE.BoxGeometry(0.18, 0.28, 0.34);
  const archCoreGeo = new THREE.TorusGeometry(archRadius, 0.11, 10, 28, Math.PI);
  const archGoldTrimGeo = new THREE.TorusGeometry(archRadius + 0.095, 0.028, 8, 28, Math.PI);
  const walkwayGeo = new THREE.BoxGeometry(archRadius * 2 + 0.14, 0.055, 0.26);
  geometriesToDispose.push(abutmentGeo, archCoreGeo, archGoldTrimGeo, walkwayGeo);

  for (const side of [-1, 1]) {
    const abut = new THREE.Mesh(abutmentGeo, darkCarbonMat);
    abut.position.set(side * archRadius, 0.14, 0);
    abut.castShadow = true;
    bridge.add(abut);
  }

  const archCore = new THREE.Mesh(archCoreGeo, darkCarbonMat);
  archCore.position.set(0, 0.24, 0);
  archCore.castShadow = true;
  bridge.add(archCore);

  // Front and back brushed gold Dunlop arch ribs
  for (const zOff of [-0.085, 0.085]) {
    const rib = new THREE.Mesh(archGoldTrimGeo, goldMat);
    rib.position.set(0, 0.24, zOff);
    bridge.add(rib);
  }

  const walkway = new THREE.Mesh(walkwayGeo, darkCarbonMat);
  walkway.position.set(0, 0.62, 0);
  bridge.add(walkway);

  return bridge;
}

function createPitComplex(
  goldMat: THREE.Material,
  darkMat: THREE.Material,
  emissiveGoldMat: THREE.Material,
  geometriesToDispose: THREE.BufferGeometry[]
): THREE.Group {
  const pit = new THREE.Group();
  // Positioned cleanly on the inside of the Pit Lane straight (matches reference photo pit hashes)
  pit.position.set(-5.45, 0.02, 4.72);
  pit.rotation.y = 0.015;

  const plinthGeo = new THREE.BoxGeometry(2.45, 0.08, 0.52);
  const bodyGeo = new THREE.BoxGeometry(2.3, 0.26, 0.36);
  const canopyGeo = new THREE.BoxGeometry(2.36, 0.045, 0.48);
  const fasciaGeo = new THREE.BoxGeometry(2.38, 0.035, 0.03);
  const lightStripGeo = new THREE.BoxGeometry(2.1, 0.025, 0.025);
  const towerGeo = new THREE.BoxGeometry(0.32, 0.68, 0.34);
  const towerCrownGeo = new THREE.BoxGeometry(0.36, 0.045, 0.38);

  geometriesToDispose.push(
    plinthGeo,
    bodyGeo,
    canopyGeo,
    fasciaGeo,
    lightStripGeo,
    towerGeo,
    towerCrownGeo
  );

  const plinth = new THREE.Mesh(plinthGeo, darkMat);
  plinth.position.y = 0.04;
  pit.add(plinth);

  const body = new THREE.Mesh(bodyGeo, darkMat);
  body.position.set(0, 0.21, -0.04);
  body.castShadow = true;
  pit.add(body);

  const canopy = new THREE.Mesh(canopyGeo, darkMat);
  canopy.position.set(0, 0.36, 0.02);
  canopy.castShadow = true;
  pit.add(canopy);

  const fascia = new THREE.Mesh(fasciaGeo, goldMat);
  fascia.position.set(0, 0.37, 0.255);
  pit.add(fascia);

  const lightStrip = new THREE.Mesh(lightStripGeo, emissiveGoldMat);
  lightStrip.position.set(0, 0.24, 0.145);
  pit.add(lightStrip);

  // Race Control Tower at eastern end of pit complex
  const tower = new THREE.Mesh(towerGeo, darkMat);
  tower.position.set(0.92, 0.42, -0.06);
  tower.castShadow = true;
  pit.add(tower);

  const towerCrown = new THREE.Mesh(towerCrownGeo, goldMat);
  towerCrown.position.set(0.92, 0.77, -0.06);
  pit.add(towerCrown);

  return pit;
}

export function buildLeMansScene(
  scene: THREE.Scene,
  maxAnisotropy: number
): LeMansSceneBundle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackRoot = new THREE.Group();
  scene.add(trackRoot);

  // 1. Matte Architectural Ground Plane extending seamlessly into horizon fog
  const gridTex = createGroundGridTexture(maxAnisotropy);
  textures.push(gridTex);
  const groundGeo = new THREE.PlaneGeometry(140, 140, 1, 1);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: gridTex,
    roughness: 0.96,
    metalness: 0.04,
    envMapIntensity: 0.2,
  });
  geometries.push(groundGeo);
  materials.push(groundMat);

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  trackRoot.add(ground);

  // Soft radial shadow grounding disc beneath circuit footprint
  const contactCanvas = document.createElement('canvas');
  contactCanvas.width = 256;
  contactCanvas.height = 256;
  const cctx = contactCanvas.getContext('2d')!;
  const radGrad = cctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  radGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  radGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
  radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cctx.fillStyle = radGrad;
  cctx.fillRect(0, 0, 256, 256);
  const contactTex = new THREE.CanvasTexture(contactCanvas);
  textures.push(contactTex);

  const contactGeo = new THREE.PlaneGeometry(26, 17);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });
  geometries.push(contactGeo);
  materials.push(contactMat);
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.012, 0.2);
  trackRoot.add(contactShadow);

  // 2. Shared PBR Materials (Obsidian Steel, Satin Asphalt, Brushed Champagne Gold)
  const { colorMap: asphaltColor, bumpMap: asphaltBump } =
    createAsphaltTextures(maxAnisotropy);
  textures.push(asphaltColor, asphaltBump);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x101014,
    roughness: 0.78,
    metalness: 0.22,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphaltColor,
    bumpMap: asphaltBump,
    bumpScale: 0.012,
    roughness: 0.72,
    metalness: 0.12,
    envMapIntensity: 0.45,
  });
  const brushedGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.45,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1a1b22,
    roughness: 0.42,
    metalness: 0.68,
  });
  const emissiveGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf4dca0,
    emissive: 0xd4af37,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.3,
  });
  materials.push(plinthMat, asphaltMat, brushedGoldMat, darkSteelMat, emissiveGoldMat);

  // 3. Exact Raised Plinth + Asphalt Deck + Brushed Gold Kerb Rails
  const plinthData = computeTrackRibbon(LEMANS_CENTERLINE, 0.49, 0.15, 0.02, true);
  const plinthGeo = ribbonToBufferGeometry(plinthData);
  geometries.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.receiveShadow = true;
  plinthMesh.castShadow = true;
  trackRoot.add(plinthMesh);

  const asphaltData = computeTrackRibbon(LEMANS_CENTERLINE, 0.36, 0.24, 0.14, true);
  const asphaltGeo = ribbonToBufferGeometry(asphaltData);
  geometries.push(asphaltGeo);
  const asphaltMesh = new THREE.Mesh(asphaltGeo, asphaltMat);
  asphaltMesh.receiveShadow = true;
  trackRoot.add(asphaltMesh);

  const leftRailGeo = buildRailTubeGeometry(asphaltData.leftEdge, 0.255, 0.032);
  const rightRailGeo = buildRailTubeGeometry(asphaltData.rightEdge, 0.255, 0.032);
  geometries.push(leftRailGeo, rightRailGeo);

  const leftRail = new THREE.Mesh(leftRailGeo, brushedGoldMat);
  const rightRail = new THREE.Mesh(rightRailGeo, brushedGoldMat);
  leftRail.castShadow = true;
  rightRail.castShadow = true;
  trackRoot.add(leftRail, rightRail);

  // 4. Exact Pit Lane Bypass Ribbon
  const pitLaneData = computeTrackRibbon(LEMANS_PIT_LANE, 0.14, 0.21, 0.02, false);
  const pitLaneGeo = ribbonToBufferGeometry(pitLaneData);
  geometries.push(pitLaneGeo);
  const pitLaneMesh = new THREE.Mesh(pitLaneGeo, darkSteelMat);
  pitLaneMesh.receiveShadow = true;
  trackRoot.add(pitLaneMesh);

  // 5. Checkered Start/Finish Line Strip (flush with polygonOffset to avoid Z-fighting)
  const checkeredTex = createCheckeredTexture(maxAnisotropy);
  textures.push(checkeredTex);
  const finishGeo = new THREE.PlaneGeometry(0.68, 0.28);
  const finishMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: checkeredTex,
    roughness: 0.55,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  geometries.push(finishGeo);
  materials.push(finishMat);

  const finishStrip = new THREE.Mesh(finishGeo, finishMat);
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.rotation.z = -getCenterlineTangentAngle(0);
  finishStrip.position.set(LEMANS_CENTERLINE[0][0], 0.262, LEMANS_CENTERLINE[0][1]);
  trackRoot.add(finishStrip);

  // 6. Architectural Landmarks (Start/Finish Gantry, Dunlop Arch Bridge, Pit Complex)
  trackRoot.add(
    createStartFinishGantry(brushedGoldMat, darkSteelMat, emissiveGoldMat, geometries)
  );
  trackRoot.add(createDunlopBridge(brushedGoldMat, darkSteelMat, geometries));
  trackRoot.add(
    createPitComplex(brushedGoldMat, darkSteelMat, emissiveGoldMat, geometries)
  );

  // 7. Instanced Gold Direction Chevrons matching the reference photo's clockwise arrows
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.22);
  arrowShape.lineTo(0.16, -0.14);
  arrowShape.lineTo(0, -0.05);
  arrowShape.lineTo(-0.16, -0.14);
  arrowShape.closePath();

  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 0.025,
    bevelEnabled: false,
  });
  arrowGeo.rotateX(Math.PI / 2);
  geometries.push(arrowGeo);

  const arrowsInstanced = new THREE.InstancedMesh(
    arrowGeo,
    emissiveGoldMat,
    LEMANS_DIRECTION_ARROWS.length
  );
  const dummy = new THREE.Object3D();
  LEMANS_DIRECTION_ARROWS.forEach((centerIdx, idx) => {
    const [ax, az] = LEMANS_CENTERLINE[centerIdx];
    const angle = getCenterlineTangentAngle(centerIdx);
    dummy.position.set(ax, 0.285, az);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    arrowsInstanced.setMatrixAt(idx, dummy.matrix);
  });
  arrowsInstanced.instanceMatrix.needsUpdate = true;
  arrowsInstanced.computeBoundingSphere();
  trackRoot.add(arrowsInstanced);

  // 8. Interactive 3D Corner Pins (4-part sculpted beacons + layer-1 click proxies)
  const cornerPins = new Map<string, CornerPinVisual>();
  const interactables: THREE.Object3D[] = [];

  const pinBaseGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.05, 16);
  const pinStemGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.44, 10);
  const pinBeaconGeo = new THREE.OctahedronGeometry(0.15, 0);
  const pinHaloGeo = new THREE.RingGeometry(0.24, 0.34, 24);
  pinHaloGeo.rotateX(-Math.PI / 2);
  const proxyGeo = new THREE.SphereGeometry(0.72, 10, 10);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

  geometries.push(pinBaseGeo, pinStemGeo, pinBeaconGeo, pinHaloGeo, proxyGeo);
  materials.push(proxyMat);

  for (const corner of LEMANS_CORNERS) {
    const [cx, cz] = corner.position;
    const pinGroup = new THREE.Group();
    pinGroup.position.set(cx, 0.25, cz);

    // Base plinth grounded flush on asphalt
    const base = new THREE.Mesh(pinBaseGeo, darkSteelMat);
    base.position.y = 0.025;
    pinGroup.add(base);

    // Machined vertical stem
    const stem = new THREE.Mesh(pinStemGeo, brushedGoldMat);
    stem.position.y = 0.26;
    pinGroup.add(stem);

    // Diamond beacon head (unique material per pin so hover/select highlights cleanly)
    const beaconMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0x6b5311,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.22,
    });
    materials.push(beaconMaterial);

    const beacon = new THREE.Mesh(pinBeaconGeo, beaconMaterial);
    beacon.position.y = 0.56;
    beacon.scale.set(0.95, 1.25, 0.95);
    pinGroup.add(beacon);

    // Ground selection halo ring
    const haloMaterial = new THREE.MeshBasicMaterial({
      color: 0xe8ca6e,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    materials.push(haloMaterial);

    const halo = new THREE.Mesh(pinHaloGeo, haloMaterial);
    halo.position.y = 0.022;
    pinGroup.add(halo);

    // Generous invisible raycast sphere on dedicated Layer 1
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.y = 0.42;
    proxy.layers.set(1);
    proxy.userData.cornerId = corner.id;
    pinGroup.add(proxy);

    trackRoot.add(pinGroup);
    interactables.push(proxy);

    cornerPins.set(corner.id, {
      id: corner.id,
      group: pinGroup,
      beacon,
      beaconMaterial,
      halo,
      haloMaterial,
      stem,
      anchorWorld: new THREE.Vector3(cx, 1.05, cz),
      proxy,
    });
  }

  return {
    trackRoot,
    cornerPins,
    interactables,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      scene.remove(trackRoot);
    },
  };
}
