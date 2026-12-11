export type TrackPoint2D = readonly [number, number];

export interface LeMansCorner {
  id: string;
  number: string;
  name: string;
  referenceLabel: string;
  sector: 'Setor 1' | 'Setor 2' | 'Setor 3';
  speedProfile: string;
  description: string;
  centerlineIndex: number;
  position: TrackPoint2D;
  /** Offset from the corner position [dx, dy, dz] where the camera settles on focus */
  cameraOffset: readonly [number, number, number];
}

export interface CameraPose {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export interface RibbonGeometryData {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  leftEdge: TrackPoint2D[];
  rightEdge: TrackPoint2D[];
}

/**
 * Exact 200-point clockwise centerline extracted directly from the official
 * Circuit de la Sarthe (24h Le Mans) reference layout provided by the user.
 * Coordinate system: X = horizontal (-10..+10), Z = depth (-5.632..+5.632),
 * preserving the exact 1.769 aspect ratio, orientation, and every corner/chicane.
 */
export const LEMANS_CENTERLINE: readonly TrackPoint2D[] = [
  [-5.347, 5.593], [-5.604, 5.593], [-5.857, 5.632], [-6.114, 5.632], [-6.367, 5.595],
  [-6.619, 5.562], [-6.866, 5.491], [-7.101, 5.389], [-7.262, 5.189], [-7.408, 4.977],
  [-7.619, 4.84], [-7.843, 4.718], [-8.01, 4.528], [-8.187, 4.341], [-8.401, 4.206],
  [-8.616, 4.07], [-8.73, 3.841], [-8.764, 3.589], [-8.832, 3.342], [-8.948, 3.124],
  [-9.189, 3.046], [-9.431, 2.963], [-9.619, 2.791], [-9.753, 2.571], [-9.869, 2.339],
  [-9.976, 2.106], [-10, 1.853], [-9.92, 1.611], [-9.749, 1.419], [-9.562, 1.242],
  [-9.366, 1.081], [-9.166, 0.92], [-8.966, 0.761], [-8.756, 0.614], [-8.554, 0.457],
  [-8.344, 0.312], [-8.124, 0.181], [-7.886, 0.082], [-7.647, -0.014], [-7.408, -0.104],
  [-7.168, -0.198], [-6.931, -0.298], [-6.693, -0.396], [-6.454, -0.489], [-6.212, -0.579],
  [-5.975, -0.677], [-5.737, -0.775], [-5.5, -0.873], [-5.259, -0.964], [-5.019, -1.058],
  [-4.782, -1.156], [-4.544, -1.254], [-4.301, -1.338], [-4.063, -1.437], [-3.826, -1.535],
  [-3.586, -1.627], [-3.343, -1.709], [-3.096, -1.764], [-2.847, -1.753], [-2.623, -1.866],
  [-2.448, -2.055], [-2.217, -2.165], [-1.977, -2.255], [-1.736, -2.347], [-1.498, -2.445],
  [-1.257, -2.534], [-1.023, -2.64], [-0.78, -2.724], [-0.543, -2.824], [-0.305, -2.918],
  [-0.064, -3.009], [0.176, -3.105], [0.415, -3.197], [0.654, -3.287], [0.892, -3.385],
  [1.129, -3.483], [1.369, -3.582], [1.608, -3.672], [1.848, -3.764], [2.087, -3.86],
  [2.327, -3.951], [2.566, -4.045], [2.803, -4.145], [3.041, -4.243], [3.28, -4.335],
  [3.516, -4.439], [3.738, -4.559], [3.877, -4.769], [4.112, -4.82], [4.37, -4.808],
  [4.619, -4.857], [4.856, -4.955], [5.094, -5.053], [5.337, -5.136], [5.592, -5.163],
  [5.843, -5.201], [6.095, -5.24], [6.348, -5.279], [6.601, -5.311], [6.854, -5.334],
  [7.107, -5.358], [7.355, -5.397], [7.608, -5.436], [7.861, -5.47], [8.116, -5.487],
  [8.369, -5.515], [8.622, -5.554], [8.87, -5.593], [9.123, -5.628], [9.38, -5.632],
  [9.639, -5.632], [9.884, -5.562], [10, -5.346], [10, -5.089], [9.963, -4.836],
  [9.921, -4.584], [9.88, -4.333], [9.823, -4.084], [9.768, -3.835], [9.721, -3.584],
  [9.664, -3.334], [9.606, -3.085], [9.531, -2.84], [9.456, -2.592], [9.366, -2.353],
  [9.26, -2.12], [9.156, -1.882], [9.056, -1.647], [8.958, -1.409], [8.844, -1.178],
  [8.744, -0.94], [8.622, -0.714], [8.491, -0.495], [8.355, -0.275], [8.224, -0.055],
  [8.083, 0.159], [7.947, 0.377], [7.804, 0.591], [7.663, 0.805], [7.504, 1.005],
  [7.296, 1.146], [7.058, 1.246], [6.868, 1.415], [6.897, 1.666], [6.954, 1.911],
  [7.048, 2.151], [7.095, 2.402], [6.984, 2.608], [6.744, 2.689], [6.505, 2.765],
  [6.263, 2.834], [6.014, 2.895], [5.773, 2.963], [5.533, 3.042], [5.288, 3.12],
  [5.054, 3.228], [4.833, 3.358], [4.601, 3.476], [4.379, 3.605], [4.158, 3.735],
  [3.936, 3.864], [3.714, 3.996], [3.494, 4.127], [3.3, 4.294], [3.106, 4.461],
  [2.9, 4.61], [2.654, 4.688], [2.403, 4.655], [2.175, 4.539], [1.975, 4.38],
  [1.75, 4.261], [1.494, 4.255], [1.239, 4.274], [0.996, 4.355], [0.81, 4.529],
  [0.645, 4.724], [0.417, 4.838], [0.16, 4.845], [-0.079, 4.755], [-0.264, 4.577],
  [-0.503, 4.494], [-0.759, 4.494], [-1.006, 4.551], [-1.255, 4.612], [-1.514, 4.612],
  [-1.771, 4.612], [-2.022, 4.655], [-2.248, 4.773], [-2.466, 4.896], [-2.711, 4.951],
  [-2.962, 5.006], [-3.202, 5.101], [-3.429, 5.212], [-3.608, 5.391], [-3.846, 5.471],
  [-4.069, 5.593], [-4.326, 5.605], [-4.58, 5.632], [-4.837, 5.632], [-5.092, 5.613],
] as const;

/** Pit lane bypass positioned along the inside of the Start/Finish straight as in the reference photo */
export const LEMANS_PIT_LANE: readonly TrackPoint2D[] = [
  [-3.85, 5.42],
  [-4.22, 5.21],
  [-4.85, 5.17],
  [-5.52, 5.17],
  [-6.22, 5.17],
  [-6.78, 5.22],
  [-7.18, 5.28],
];

/** Centerline indices where clockwise direction chevrons appear in the reference diagram */
export const LEMANS_DIRECTION_ARROWS: readonly number[] = [23, 73, 102, 128, 157];

export const LEMANS_CORNERS: readonly LeMansCorner[] = [
  {
    id: 'largada',
    number: '01',
    name: 'Reta de Largada & Pit Lane',
    referenceLabel: 'Start / Finish',
    sector: 'Setor 1',
    speedProfile: 'Trocas de Stint · Grid',
    description:
      'Linha de chegada oficial e corredor dos boxes onde as seleções realizam os revezamentos de pilotos durante as 3 horas de Endurance.',
    centerlineIndex: 0,
    position: LEMANS_CENTERLINE[0],
    cameraOffset: [0.2, 4.2, 5.4],
  },
  {
    id: 'dunlop',
    number: '02',
    name: 'Curva & Chicane Dunlop',
    referenceLabel: 'Dunlop-Bogen',
    sector: 'Setor 1',
    speedProfile: 'Alta · Sob a Ponte Dunlop',
    description:
      'Curva rápida para a direita seguida pela subida até a chicane sob o icônico arco Dunlop, ponto clássico de ultrapassagem na largada.',
    centerlineIndex: 12,
    position: LEMANS_CENTERLINE[12],
    cameraOffset: [-2.6, 4.1, 4.8],
  },
  {
    id: 'esses',
    number: '03',
    name: 'Esses da Floresta',
    referenceLabel: 'Esses de la Forêt',
    sector: 'Setor 1',
    speedProfile: 'Fluxo Técnico',
    description:
      'Descida sinuosa em alta velocidade que exige precisão de traçado e controle de transferência de peso antes da aproximação à Tertre Rouge.',
    centerlineIndex: 19,
    position: LEMANS_CENTERLINE[19],
    cameraOffset: [-3.4, 4.0, 4.4],
  },
  {
    id: 'tertre-rouge',
    number: '04',
    name: 'Tertre Rouge',
    referenceLabel: 'Tertre Rouge',
    sector: 'Setor 1',
    speedProfile: 'Saída Crítica',
    description:
      'Curva decisiva à direita que lança os carros na lendária reta Les Hunaudières — qualquer perda de tração custa décimos preciosos na reta.',
    centerlineIndex: 26,
    position: LEMANS_CENTERLINE[26],
    cameraOffset: [-3.6, 4.2, 4.4],
  },
  {
    id: 'hunaudieres',
    number: '05',
    name: 'Les Hunaudières',
    referenceLabel: 'Les Hunaudières',
    sector: 'Setor 2',
    speedProfile: 'Velocidade Máxima · Vácuo',
    description:
      'A lendária reta de Mulsanne onde o trabalho de vácuo entre seleções e o acerto aerodinâmico definem os duelos de velocidade final.',
    centerlineIndex: 43,
    position: LEMANS_CENTERLINE[43],
    cameraOffset: [-1.4, 4.5, 5.2],
  },
  {
    id: 'playstation',
    number: '06',
    name: 'Chicane PlayStation',
    referenceLabel: 'PlayStation-Schikane',
    sector: 'Setor 2',
    speedProfile: 'Frenagem Forte · 1ª Chicane',
    description:
      'Primeira chicane da reta Les Hunaudières (direita-esquerda), exigindo frenagem limpa após velocidade máxima e ataque controlado às zebras.',
    centerlineIndex: 58,
    position: LEMANS_CENTERLINE[58],
    cameraOffset: [0.4, 4.0, 5.1],
  },
  {
    id: 'michelin',
    number: '07',
    name: 'Chicane Michelin',
    referenceLabel: 'Michelin-Schikane',
    sector: 'Setor 2',
    speedProfile: 'Frenagem Forte · 2ª Chicane',
    description:
      'Segunda chicane de Les Hunaudières (esquerda-direita), abrindo o último trecho de alta velocidade rumo ao extremo leste do circuito.',
    centerlineIndex: 87,
    position: LEMANS_CENTERLINE[87],
    cameraOffset: [1.0, 4.0, 5.1],
  },
  {
    id: 'mulsanne',
    number: '08',
    name: 'Curva Mulsanne',
    referenceLabel: 'Mulsanne-Kurve',
    sector: 'Setor 2',
    speedProfile: 'Frenagem Extrema · 90°+',
    description:
      'A freada mais exigente do traçado ao final da reta: curva fechada à direita que testa consistência de freios e retomada de marcha.',
    centerlineIndex: 111,
    position: LEMANS_CENTERLINE[111],
    cameraOffset: [2.8, 4.2, 4.8],
  },
  {
    id: 'indianapolis',
    number: '09',
    name: 'Curva Indianapolis',
    referenceLabel: 'Indianapolis-Kurve',
    sector: 'Setor 3',
    speedProfile: 'Inclinada · Alta Precisão',
    description:
      'Desvio rápido à direita seguido imediatamente por uma curva inclinada à esquerda onde o carro entra em apoio total sob frenagem.',
    centerlineIndex: 142,
    position: LEMANS_CENTERLINE[142],
    cameraOffset: [3.2, 3.8, 4.4],
  },
  {
    id: 'arnage',
    number: '10',
    name: 'Curva Arnage',
    referenceLabel: 'Arnage',
    sector: 'Setor 3',
    speedProfile: 'Ponto Mais Lento · 90°',
    description:
      'Curva mais lenta de Le Mans, logo após Indianapolis: exige paciência no acelerador para construir velocidade em direção às Curvas Porsche.',
    centerlineIndex: 146,
    position: LEMANS_CENTERLINE[146],
    cameraOffset: [3.2, 3.8, 4.4],
  },
  {
    id: 'porsche',
    number: '11',
    name: 'Curvas Porsche',
    referenceLabel: 'Virages Porsche',
    sector: 'Setor 3',
    speedProfile: 'Sequência de Alta Velocidade',
    description:
      'O trecho mais eletrizante do circuito: sucessão rápida de curvas em S com muros próximos onde coragem e ritmo de corrida brilham.',
    centerlineIndex: 171,
    position: LEMANS_CENTERLINE[171],
    cameraOffset: [0.8, 4.6, 5.6],
  },
  {
    id: 'ford',
    number: '12',
    name: 'Chicanes Ford',
    referenceLabel: 'Chicanes Ford',
    sector: 'Setor 3',
    speedProfile: 'Trecho Final · Entrada dos Boxes',
    description:
      'Dupla chicane técnica no fim da volta que antecede a reta dos boxes e define tanto a entrada no pit lane quanto o sprint até a bandeirada.',
    centerlineIndex: 193,
    position: LEMANS_CENTERLINE[193],
    cameraOffset: [-0.8, 4.0, 5.2],
  },
] as const;

export function getOverviewCameraPose(aspect = 1.45): CameraPose {
  // Fit the full 20x11.2 Circuit de la Sarthe cleanly inside the unobstructed upper canvas
  // on both wide desktop viewports and narrow mobile screens.
  const clampedAspect = Math.max(0.68, Math.min(2.2, aspect));
  const widthFitFactor = Math.max(1, 1.45 / clampedAspect);
  const y = +(18.8 * widthFitFactor).toFixed(2);
  const z = +(16.6 * widthFitFactor).toFixed(2);
  return {
    position: [0.25, y, z],
    target: [0.1, 0.1, 1.55],
  };
}

export function getCornerCameraPose(corner: LeMansCorner): CameraPose {
  const [cx, cz] = corner.position;
  const [ox, oy, oz] = corner.cameraOffset;
  return {
    position: [cx + ox * 1.08, oy + 0.7, cz + oz * 1.12],
    target: [cx, 0.25, cz + 0.65],
  };
}

export function getCornerById(id: string | null): LeMansCorner | null {
  if (!id) return null;
  return LEMANS_CORNERS.find((corner) => corner.id === id) ?? null;
}

export function getNextCornerId(currentId: string | null): string {
  if (!currentId) return LEMANS_CORNERS[0].id;
  const idx = LEMANS_CORNERS.findIndex((c) => c.id === currentId);
  if (idx === -1) return LEMANS_CORNERS[0].id;
  return LEMANS_CORNERS[(idx + 1) % LEMANS_CORNERS.length].id;
}

export function getPrevCornerId(currentId: string | null): string {
  if (!currentId) return LEMANS_CORNERS[LEMANS_CORNERS.length - 1].id;
  const idx = LEMANS_CORNERS.findIndex((c) => c.id === currentId);
  if (idx === -1) return LEMANS_CORNERS[LEMANS_CORNERS.length - 1].id;
  return LEMANS_CORNERS[(idx - 1 + LEMANS_CORNERS.length) % LEMANS_CORNERS.length].id;
}

/**
 * Pure closed-loop 3D ribbon builder with miter clamping so sharp corners
 * (Mulsanne, Indianapolis, Arnage, Dunlop) extrude cleanly without self-folding.
 * Produces top asphalt face + left/right bevel walls + bottom cap edges.
 */
export function computeTrackRibbon(
  centerline: readonly TrackPoint2D[],
  halfWidth: number,
  topY: number,
  bottomY: number,
  closed = true
): RibbonGeometryData {
  const n = centerline.length;
  const leftEdge: TrackPoint2D[] = [];
  const rightEdge: TrackPoint2D[] = [];
  const arcLengths: number[] = [0];

  for (let i = 0; i < n; i++) {
    const curr = centerline[i];
    const prev = closed
      ? centerline[(i - 1 + n) % n]
      : centerline[Math.max(0, i - 1)];
    const next = closed
      ? centerline[(i + 1) % n]
      : centerline[Math.min(n - 1, i + 1)];

    if (i > 0) {
      const p0 = centerline[i - 1];
      arcLengths.push(arcLengths[i - 1] + Math.hypot(curr[0] - p0[0], curr[1] - p0[1]));
    }

    let t1x = curr[0] - prev[0];
    let t1z = curr[1] - prev[1];
    const l1 = Math.hypot(t1x, t1z) || 1;
    t1x /= l1;
    t1z /= l1;

    let t2x = next[0] - curr[0];
    let t2z = next[1] - curr[1];
    const l2 = Math.hypot(t2x, t2z) || 1;
    t2x /= l2;
    t2z /= l2;

    // For endpoints of open ribbons (pit lane), use single-sided tangent
    if (!closed && i === 0) {
      t1x = t2x;
      t1z = t2z;
    } else if (!closed && i === n - 1) {
      t2x = t1x;
      t2z = t1z;
    }

    // Normals in XZ plane (perpendicular to tangent)
    const n1x = -t1z;
    const n1z = t1x;
    const n2x = -t2z;
    const n2z = t2x;

    let mx = n1x + n2x;
    let mz = n1z + n2z;
    const mLen = Math.hypot(mx, mz);
    if (mLen < 1e-4) {
      mx = n1x;
      mz = n1z;
    } else {
      mx /= mLen;
      mz /= mLen;
    }

    const dot = Math.max(0.55, mx * n1x + mz * n1z);
    const miterScale = Math.min(1.45, 1 / dot);
    const offset = halfWidth * miterScale;

    leftEdge.push([curr[0] + mx * offset, curr[1] + mz * offset]);
    rightEdge.push([curr[0] - mx * offset, curr[1] - mz * offset]);
  }

  const totalArc =
    arcLengths[n - 1] +
    (closed
      ? Math.hypot(
          centerline[0][0] - centerline[n - 1][0],
          centerline[0][1] - centerline[n - 1][1]
        )
      : 0);

  const ringCount = closed ? n + 1 : n;
  // 6 vertices per ring:
  // 0: top-left, 1: top-right (up normal)
  // 2: side-left-top, 3: side-left-bottom (outward left normal)
  // 4: side-right-top, 5: side-right-bottom (outward right normal)
  const vertsPerRing = 6;
  const positions = new Float32Array(ringCount * vertsPerRing * 3);
  const normals = new Float32Array(ringCount * vertsPerRing * 3);
  const uvs = new Float32Array(ringCount * vertsPerRing * 2);

  for (let r = 0; r < ringCount; r++) {
    const idx = r % n;
    const [lx, lz] = leftEdge[idx];
    const [rx, rz] = rightEdge[idx];
    const u = r === n ? totalArc : arcLengths[idx];
    const vCoord = u * 0.45;

    let outLx = lx - rx;
    let outLz = lz - rz;
    const outLen = Math.hypot(outLx, outLz) || 1;
    outLx /= outLen;
    outLz /= outLen;

    const base = r * vertsPerRing;
    const setV = (
      slot: number,
      px: number,
      py: number,
      pz: number,
      nx: number,
      ny: number,
      nz: number,
      uu: number,
      vv: number
    ) => {
      const vi = base + slot;
      positions[vi * 3] = px;
      positions[vi * 3 + 1] = py;
      positions[vi * 3 + 2] = pz;
      normals[vi * 3] = nx;
      normals[vi * 3 + 1] = ny;
      normals[vi * 3 + 2] = nz;
      uvs[vi * 2] = uu;
      uvs[vi * 2 + 1] = vv;
    };

    setV(0, lx, topY, lz, 0, 1, 0, 0, vCoord);
    setV(1, rx, topY, rz, 0, 1, 0, 1, vCoord);
    setV(2, lx, topY, lz, outLx, 0.15, outLz, 0, vCoord);
    setV(3, lx, bottomY, lz, outLx, 0.15, outLz, 1, vCoord);
    setV(4, rx, topY, rz, -outLx, 0.15, -outLz, 0, vCoord);
    setV(5, rx, bottomY, rz, -outLx, 0.15, -outLz, 1, vCoord);
  }

  const segCount = ringCount - 1;
  // 3 quads per segment (top + left wall + right wall) = 6 triangles = 18 indices
  const indices = new Uint32Array(segCount * 18);
  let ptr = 0;

  for (let r = 0; r < segCount; r++) {
    const a = r * vertsPerRing;
    const b = (r + 1) * vertsPerRing;

    // Top face (CCW viewed from +Y)
    indices[ptr++] = a + 0;
    indices[ptr++] = b + 0;
    indices[ptr++] = a + 1;
    indices[ptr++] = a + 1;
    indices[ptr++] = b + 0;
    indices[ptr++] = b + 1;

    // Left outer wall
    indices[ptr++] = a + 2;
    indices[ptr++] = a + 3;
    indices[ptr++] = b + 2;
    indices[ptr++] = b + 2;
    indices[ptr++] = a + 3;
    indices[ptr++] = b + 3;

    // Right outer wall
    indices[ptr++] = a + 4;
    indices[ptr++] = b + 4;
    indices[ptr++] = a + 5;
    indices[ptr++] = a + 5;
    indices[ptr++] = b + 4;
    indices[ptr++] = b + 5;
  }

  return { positions, normals, uvs, indices, leftEdge, rightEdge };
}
