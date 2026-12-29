export interface EdgeOrigin {
  id: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  label: string;
}

export interface EdgePop {
  id: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  latencyMs: number;
  statusLabel: string;
  featured?: boolean;
}

export const EDGE_ORIGIN: EdgeOrigin = {
  id: "eu-south-2",
  city: "Madrid",
  region: "eu-south-2",
  lat: 40.42,
  lon: -3.7,
  label: "Origin · AWS Spain",
};

export const EDGE_POPS: EdgePop[] = [
  {
    id: "eu-central-1",
    city: "Frankfurt",
    region: "eu-central-1",
    lat: 50.11,
    lon: 8.68,
    latencyMs: 14,
    statusLabel: "Edge Cache HIT",
    featured: true,
  },
  {
    id: "eu-west-2",
    city: "London",
    region: "eu-west-2",
    lat: 51.51,
    lon: -0.13,
    latencyMs: 18,
    statusLabel: "Edge Cache HIT",
  },
  {
    id: "us-east-1",
    city: "Virginia",
    region: "us-east-1",
    lat: 39.04,
    lon: -77.49,
    latencyMs: 84,
    statusLabel: "TLS 1.3 · Edge PoP",
    featured: true,
  },
  {
    id: "sa-east-1",
    city: "São Paulo",
    region: "sa-east-1",
    lat: -23.55,
    lon: -46.63,
    latencyMs: 138,
    statusLabel: "TLS 1.3 · Edge PoP",
    featured: true,
  },
  {
    id: "ap-southeast-1",
    city: "Singapore",
    region: "ap-southeast-1",
    lat: 1.35,
    lon: 103.82,
    latencyMs: 168,
    statusLabel: "TLS 1.3 · Edge PoP",
  },
  {
    id: "ap-northeast-1",
    city: "Tokyo",
    region: "ap-northeast-1",
    lat: 35.68,
    lon: 139.65,
    latencyMs: 192,
    statusLabel: "TLS 1.3 · Edge PoP",
    featured: true,
  },
];

type Ring = [number, number][];

// Simplified yet geographically faithful coastline polygons [lon, lat]
// covering all major landmasses so the dot-matrix globe reads immediately as Earth.
const CONTINENT_POLYGONS: Ring[] = [
  // North America
  [
    [-168, 66], [-162, 70], [-141, 70], [-128, 70], [-110, 68], [-95, 69],
    [-82, 66], [-78, 62], [-80, 56], [-76, 52], [-66, 54], [-55, 52],
    [-60, 46], [-66, 45], [-70, 42], [-74, 40], [-76, 35], [-81, 30],
    [-80, 25], [-83, 29], [-90, 29], [-97, 26], [-97, 21], [-91, 18],
    [-87, 21], [-88, 17], [-83, 15], [-83, 10], [-78, 8], [-82, 8],
    [-87, 13], [-93, 15], [-100, 17], [-105, 20], [-110, 24], [-114, 31],
    [-117, 32], [-121, 35], [-124, 41], [-124, 48], [-131, 55], [-140, 60],
    [-152, 59], [-162, 55], [-165, 60], [-168, 66],
  ],
  // Greenland
  [
    [-53, 60], [-42, 60], [-30, 68], [-20, 74], [-22, 81], [-38, 83],
    [-58, 81], [-68, 76], [-56, 70], [-51, 65], [-53, 60],
  ],
  // South America
  [
    [-78, 9], [-72, 12], [-62, 10], [-52, 4], [-48, -1], [-39, -3],
    [-35, -7], [-38, -13], [-41, -22], [-48, -26], [-53, -33], [-60, -38],
    [-65, -43], [-68, -52], [-71, -55], [-75, -50], [-73, -40], [-71, -30],
    [-70, -18], [-77, -12], [-81, -5], [-79, 2], [-78, 9],
  ],
  // Cuba / Caribbean hint
  [
    [-85, 22], [-79, 23], [-74, 20], [-78, 19], [-83, 21], [-85, 22],
  ],
  // Continental Europe & Iberia & Italy & Greece & Scandinavia
  [
    [-9.5, 37], [-9.2, 43], [-4, 43.5], [-1.5, 43.5], [-4.5, 48], [2, 51],
    [5, 53.5], [8.5, 54.5], [10.5, 57], [12.5, 56], [10, 54.5], [15, 54.5],
    [20, 55], [24, 57], [28, 60], [22, 61], [21, 64], [25, 66],
    [20, 65], [18, 60], [15, 56], [13, 55.5], [10.5, 59], [5.5, 59],
    [5.2, 62.5], [11, 66], [16, 69], [28, 71], [32, 69], [41, 67],
    [44, 66], [56, 68], [60, 64], [58, 52], [44, 46], [38, 45],
    [32, 46], [29, 43], [27, 41], [24, 38], [20, 39], [19, 42],
    [13.5, 45.5], [16.5, 41.5], [18.2, 40], [16, 38.2], [12.5, 41.5], [9, 44.3],
    [5, 43.3], [3, 42], [0, 39], [-2, 36.8], [-5.6, 36], [-9.5, 37],
  ],
  // Great Britain
  [
    [-5.5, 50], [-2, 50.5], [1.6, 51.2], [1.8, 52.8], [0, 53.6],
    [-1.8, 55.5], [-2, 57.6], [-4.5, 58.6], [-6.2, 57], [-5, 54.5],
    [-4.8, 52], [-5.5, 50],
  ],
  // Ireland
  [
    [-10.2, 51.8], [-6.2, 52.2], [-5.6, 54.6], [-8.5, 55.2], [-10.2, 53.5], [-10.2, 51.8],
  ],
  // Iceland
  [
    [-24, 64], [-18, 63.5], [-14, 65], [-16, 66.5], [-22, 66], [-24, 64],
  ],
  // Africa
  [
    [-17, 15], [-16, 21], [-12, 28], [-6, 35.5], [3, 36.8], [10, 37],
    [12, 33], [20, 32], [25, 31.5], [32.5, 31.5], [34, 27], [38, 21],
    [43, 12], [51, 11.5], [47, 5], [41, -2], [40, -11], [35, -18],
    [35, -24], [29, -31], [23, -34], [18, -34], [15, -26], [12, -16],
    [12, -6], [9, 3], [2, 6], [-5, 5], [-10, 6], [-15, 11], [-17, 15],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -14], [49, -12], [46, -15], [44, -20], [44, -25],
  ],
  // Eurasia / Middle East / India / SE Asia / China / Siberia
  [
    [27, 41], [35, 42], [42, 42], [44, 46], [56, 50], [60, 64],
    [56, 68], [72, 71], [90, 74], [112, 73], [134, 71], [156, 69],
    [176, 66], [170, 60], [160, 56], [156, 51], [142, 54], [138, 46],
    [131, 42], [129, 35], [126, 36], [125, 39], [121, 39], [122, 31],
    [119, 24], [110, 20], [108, 15], [105, 9], [102, 12], [101, 4],
    [103.5, 1.3], [100, 5], [98, 16], [92, 22], [87, 21], [80, 13],
    [77, 8], [72, 20], [66, 25], [59, 25], [56, 26], [51, 29],
    [50, 23], [59, 22], [53, 16], [44, 13], [39, 21], [35, 30],
    [36, 36], [30, 36.5], [27, 37], [27, 41],
  ],
  // Japan
  [
    [130, 31], [132, 33], [136, 34], [140, 35], [142, 39], [145, 44],
    [141, 44], [139, 38], [135, 36], [131, 34], [130, 31],
  ],
  // Sumatra / Java
  [
    [95, 5], [100, 1], [105, -5], [114, -8], [114, -9], [104, -6.5], [98, -1], [95, 5],
  ],
  // Borneo
  [
    [109, 1], [115, 5], [119, 2], [116, -4], [111, -3], [109, 1],
  ],
  // Philippines
  [
    [120, 18], [122, 18], [126, 7], [123, 7], [120, 14], [120, 18],
  ],
  // New Guinea
  [
    [132, -2], [141, -3], [150, -10], [146, -10], [138, -7], [132, -4], [132, -2],
  ],
  // Australia
  [
    [114, -22], [122, -18], [131, -12], [136, -12], [142, -11], [145, -16],
    [151, -24], [153, -28], [150, -37], [141, -38], [133, -32], [122, -34],
    [115, -34], [113, -27], [114, -22],
  ],
  // New Zealand
  [
    [167, -46], [173, -41], [175, -35], [178, -37], [174, -43], [169, -46], [167, -46],
  ],
];

const POLY_BOXES = CONTINENT_POLYGONS.map((ring) => {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return { ring, minLon, maxLon, minLat, maxLat };
});

function pointInRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointOnLand(lat: number, lon: number): boolean {
  for (let i = 0; i < POLY_BOXES.length; i++) {
    const b = POLY_BOXES[i];
    if (lon < b.minLon || lon > b.maxLon || lat < b.minLat || lat > b.maxLat) {
      continue;
    }
    if (pointInRing(lon, lat, b.ring)) return true;
  }
  return false;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function latLonToVec3(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lon + 180) * DEG2RAD;
  return {
    x: -radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * Evenly distributes Fibonacci sphere samples and keeps only those falling on land.
 */
export function generateLandPoints(
  totalSamples = 5200,
  radius = 2.085
): Float32Array {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const out: number[] = [];

  for (let i = 0; i < totalSamples; i++) {
    const yNorm = 1 - (i / (totalSamples - 1)) * 2;
    const lat = Math.asin(yNorm) * RAD2DEG;
    if (lat < -58 || lat > 84) continue;
    const rawLon = ((goldenAngle * i * RAD2DEG + 180) % 360) - 180;
    const lon = rawLon < -180 ? rawLon + 360 : rawLon;

    if (isPointOnLand(lat, lon)) {
      const p = latLonToVec3(lat, lon, radius);
      out.push(p.x, p.y, p.z);
    }
  }

  return new Float32Array(out);
}

/**
 * Exact rotation.y and rotation.x that brings (lat, lon) to face +Z camera.
 */
export function getRotationForLatLon(lat: number, lon: number) {
  return {
    rotX: Math.max(-0.55, Math.min(0.62, lat * DEG2RAD * 0.58)),
    rotY: -Math.PI / 2 - lon * DEG2RAD,
  };
}

export function getMidpointLatLon(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const p1 = latLonToVec3(lat1, lon1, 1);
  const p2 = latLonToVec3(lat2, lon2, 1);
  const mx = p1.x + p2.x;
  const my = p1.y + p2.y;
  const mz = p1.z + p2.z;
  const len = Math.hypot(mx, my, mz) || 1;
  const nx = mx / len;
  const ny = my / len;
  const nz = mz / len;
  const lat = Math.asin(Math.max(-1, Math.min(1, ny))) * RAD2DEG;
  const lon = Math.atan2(-nz, nx) * RAD2DEG;
  return { lat, lon };
}
