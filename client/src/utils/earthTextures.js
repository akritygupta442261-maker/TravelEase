import * as THREE from 'three';

/**
 * High-detail real-world continental & island polygons in [lng, lat] degrees so
 * the procedural 3D globe renders crisp, recognizable Earth geography with zero
 * external texture dependencies or CORS failures.
 */
const CONTINENT_POLYGONS = [
  // North America
  [
    [-168, 65], [-165, 68], [-156, 71], [-145, 70], [-134, 69], [-124, 71],
    [-112, 74], [-96, 74], [-84, 70], [-78, 64], [-66, 62], [-61, 53],
    [-55, 51], [-53, 47], [-60, 46], [-66, 44], [-70, 42], [-75, 35],
    [-80, 31], [-80, 25], [-82, 26], [-84, 30], [-89, 29], [-95, 29],
    [-97, 26], [-96, 20], [-91, 19], [-88, 21], [-87, 18], [-84, 14],
    [-83, 10], [-78, 8], [-80, 7], [-85, 10], [-90, 14], [-95, 16],
    [-103, 18], [-106, 23], [-111, 24], [-114, 31], [-117, 32], [-121, 35],
    [-124, 40], [-124, 46], [-125, 49], [-131, 54], [-137, 58], [-146, 60],
    [-152, 59], [-158, 56], [-164, 55], [-161, 59], [-166, 61],
  ],
  // Greenland
  [
    [-54, 60], [-44, 60], [-36, 65], [-22, 70], [-18, 77], [-20, 82],
    [-38, 83], [-56, 82], [-70, 77], [-60, 72], [-53, 66],
  ],
  // Iceland
  [
    [-24, 65], [-19, 66], [-14, 65], [-15, 63], [-22, 63],
  ],
  // Cuba & Hispaniola
  [
    [-85, 22], [-79, 23], [-74, 20], [-78, 20], [-83, 21],
  ],
  [
    [-74, 19], [-69, 19], [-68, 18], [-73, 18],
  ],
  // South America
  [
    [-78, 9], [-75, 11], [-71, 12], [-66, 10], [-61, 10], [-54, 5],
    [-50, 1], [-44, -2], [-35, -6], [-38, -13], [-39, -18], [-41, -22],
    [-46, -24], [-49, -28], [-53, -34], [-58, -38], [-64, -41], [-65, -45],
    [-67, -50], [-69, -55], [-73, -54], [-75, -48], [-74, -42], [-72, -35],
    [-71, -28], [-70, -18], [-76, -14], [-81, -5], [-80, 1], [-78, 5],
  ],
  // Continental Europe
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [5, 53], [8, 55],
    [10, 57], [11, 54], [14, 54], [19, 55], [22, 57], [24, 59], [28, 60],
    [22, 64], [25, 66], [19, 69], [28, 71], [40, 68], [44, 66], [58, 68],
    [60, 58], [55, 51], [48, 46], [40, 44], [36, 46], [30, 45], [29, 41],
    [24, 38], [22, 37], [19, 40], [16, 38], [13, 42], [10, 44], [6, 43],
    [3, 42], [0, 39], [-5, 36],
  ],
  // Scandinavia Peninsula
  [
    [5, 59], [6, 62], [11, 65], [16, 69], [21, 70], [20, 66], [17, 62],
    [15, 56], [12, 56], [10, 59], [7, 58],
  ],
  // UK & Ireland
  [
    [-6, 50], [-2, 50], [1, 52], [-1, 55], [-2, 58], [-6, 58], [-5, 54], [-5, 51],
  ],
  [
    [-10, 52], [-9, 55], [-6, 55], [-6, 52],
  ],
  // Italy & Sicily
  [
    [8, 44], [12, 44], [15, 41], [18, 40], [16, 38], [13, 38], [13, 41], [10, 43],
  ],
  // Africa
  [
    [-17, 15], [-16, 21], [-12, 28], [-6, 36], [3, 37], [10, 37], [12, 33],
    [20, 32], [26, 31], [33, 31], [35, 26], [39, 19], [43, 12], [51, 12],
    [49, 6], [44, 1], [41, -4], [40, -11], [36, -18], [35, -24], [32, -29],
    [26, -34], [19, -35], [16, -29], [14, -22], [12, -13], [11, -5],
    [9, 4], [4, 5], [-4, 5], [-10, 6], [-15, 11],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -16], [49, -12], [46, -16], [44, -20],
  ],
  // Middle East & Asia
  [
    [27, 41], [35, 42], [41, 42], [47, 45], [53, 47], [58, 53], [60, 68],
    [70, 72], [85, 74], [104, 77], [122, 74], [142, 73], [165, 70], [178, 66],
    [170, 60], [162, 54], [157, 51], [154, 56], [144, 58], [139, 54],
    [136, 46], [132, 43], [128, 40], [129, 36], [126, 35], [125, 38],
    [122, 40], [118, 39], [122, 36], [120, 32], [122, 29], [120, 24],
    [114, 22], [109, 20], [109, 13], [105, 9], [102, 13], [101, 10],
    [104, 2], [101, 4], [98, 9], [97, 16], [94, 17], [91, 22], [87, 21],
    [82, 16], [79, 10], [77, 8], [74, 15], [72, 20], [68, 23], [65, 25],
    [59, 25], [55, 26], [51, 26], [49, 29], [53, 24], [58, 22], [53, 16],
    [45, 13], [43, 13], [39, 21], [35, 29], [36, 35], [32, 36], [27, 38],
  ],
  // Sri Lanka
  [
    [80, 9], [82, 8], [81, 6], [79.8, 7],
  ],
  // Taiwan
  [
    [120.2, 22], [121.8, 24.8], [121.4, 25.1], [120.1, 23.2],
  ],
  // Japan
  [
    [130, 31], [132, 33], [135, 34], [138, 35], [140.8, 36], [141.5, 40],
    [140.5, 41.2], [139.5, 38], [137, 37], [134, 35.5], [131, 34], [129.8, 32.5],
  ],
  [
    [140, 41.8], [143, 42.2], [145.5, 44], [143, 45.2], [141.5, 45.4],
    [140.5, 43.2],
  ],
  // Philippines
  [
    [120, 14], [122.2, 18.2], [122.6, 14.5], [121.5, 12.2], [119.8, 13.5],
  ],
  [
    [122, 9], [126, 9], [126.2, 6.2], [122.5, 6.8],
  ],
  // Indonesia & New Guinea
  [
    [95.5, 5.5], [99.5, 3.5], [104.5, -1.5], [105.8, -5.8], [103.5, -5.2],
    [99.8, -0.8], [96.5, 3.5],
  ],
  [
    [105.5, -6.2], [114.4, -7.8], [114.2, -8.5], [106, -7.2],
  ],
  [
    [109, -2.8], [114.5, -3.5], [118, -1.2], [118.8, 4.5], [116.5, 6.8],
    [113.5, 3.5], [110, 1.5],
  ],
  [
    [119, -5.2], [122.8, -4.5], [121.5, -1.5], [125, 1.5], [121, 1.2],
    [119.2, -1.8],
  ],
  [
    [131, -2], [137, -2.5], [143, -5.5], [150, -10.2], [144, -8.5],
    [138, -8.2], [133, -4.5],
  ],
  // Australia & Tasmania
  [
    [114, -22], [119, -20], [123, -17], [129, -15], [131, -12], [136, -12],
    [137, -15], [141, -16], [142.5, -11], [145, -15], [149, -20], [153, -27],
    [151, -33], [149.5, -37.5], [144, -38.5], [139, -36], [136, -34],
    [131, -32], [124, -34], [115.5, -34], [115, -31], [113.5, -26],
  ],
  [
    [144.8, -41.2], [148.2, -41.2], [147.8, -43.2], [145.5, -43],
  ],
  // New Zealand
  [
    [173, -35], [178, -37.5], [176, -41], [174, -41], [172.5, -38],
  ],
  [
    [167, -46], [171, -44], [174, -41.5], [172, -41], [168, -44],
  ],
  // Antarctica
  [
    [-180, -72], [-130, -74], [-75, -72], [-60, -64], [-40, -73], [0, -70],
    [45, -68], [85, -67], [135, -66], [170, -72], [180, -73], [180, -90],
    [-180, -90],
  ],
];

const POLAR_INDEX = CONTINENT_POLYGONS.length - 1;

function drawPolygon(ctx, width, height, coords) {
  ctx.beginPath();
  coords.forEach(([lng, lat], idx) => {
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates deep-navy and subtle champagne-gold cartographic Three.js textures
 * matching the refined editorial 3D globe aesthetic:
 * - albedoMap: deep navy/blue oceans + dark slate continents with thin champagne-gold outlines
 * - roughnessMap: subtle ocean reflections vs matte landmass
 * - emissiveMap: restrained outline warmth & soft golden city markers (no harsh neon)
 */
export function createEarthTextures() {
  const width = 2048;
  const height = 1024;
  const rand = seededRandom(4219);

  // 1. Albedo Canvas
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext('2d');

  // Deep navy & dark blue oceanic surface
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#091B2E');
  oceanGrad.addColorStop(0.25, '#0B2138');
  oceanGrad.addColorStop(0.5, '#0F2B46');
  oceanGrad.addColorStop(0.75, '#0B2138');
  oceanGrad.addColorStop(1, '#091B2E');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle deep oceanic current shading
  for (let i = 0; i < 60; i += 1) {
    const cx = rand() * width;
    const cy = 90 + rand() * (height - 180);
    const rx = 60 + rand() * 180;
    const ry = 20 + rand() * 60;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    glow.addColorStop(0, 'rgba(32, 92, 134, 0.20)');
    glow.addColorStop(1, 'rgba(9, 27, 46, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fine, muted geographical grid lines on texture (15° spacing)
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 165, 196, 0.14)';
  ctx.lineWidth = 1;
  for (let lng = -165; lng <= 180; lng += 15) {
    const x = ((lng + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle fine topographic micro-texture pattern for continents
  const patternCanvas = document.createElement('canvas');
  patternCanvas.width = 12;
  patternCanvas.height = 12;
  const pCtx = patternCanvas.getContext('2d');
  pCtx.clearRect(0, 0, 12, 12);
  pCtx.fillStyle = 'rgba(212, 180, 117, 0.18)';
  pCtx.beginPath();
  pCtx.arc(3, 3, 1.0, 0, Math.PI * 2);
  pCtx.arc(9, 9, 1.0, 0, Math.PI * 2);
  pCtx.fill();
  const subtleDotPattern = ctx.createPattern(patternCanvas, 'repeat');

  // Fill continents with dark slate/warm charcoal + thin subtle champagne-gold coastline outline
  CONTINENT_POLYGONS.forEach((poly, idx) => {
    drawPolygon(ctx, width, height, poly);
    if (idx === POLAR_INDEX) {
      ctx.fillStyle = 'rgba(56, 82, 108, 0.32)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(196, 169, 116, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      return;
    }

    const landGrad = ctx.createLinearGradient(0, 80, 0, height - 100);
    landGrad.addColorStop(0, '#273746');
    landGrad.addColorStop(0.4, '#31424F');
    landGrad.addColorStop(0.65, '#38464E');
    landGrad.addColorStop(1, '#283846');
    ctx.fillStyle = landGrad;
    ctx.fill();

    if (subtleDotPattern) {
      ctx.fillStyle = subtleDotPattern;
      ctx.fill();
    }

    // Thin, subtle champagne-gold continent outline
    ctx.strokeStyle = 'rgba(216, 184, 120, 0.85)';
    ctx.lineWidth = 1.9;
    ctx.stroke();
  });

  // 2. Roughness Canvas (Oceans = satin reflective ~0.34, Land = matte ~0.68)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#565656';
  rCtx.fillRect(0, 0, width, height);
  CONTINENT_POLYGONS.forEach((poly, idx) => {
    if (idx === POLAR_INDEX) return;
    drawPolygon(rCtx, width, height, poly);
    rCtx.fillStyle = '#ADADAD';
    rCtx.fill();
  });

  // 3. Emissive Canvas (very restrained subtle outline + soft golden city points)
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const eCtx = emissiveCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, width, height);

  CONTINENT_POLYGONS.forEach((poly, idx) => {
    if (idx === POLAR_INDEX) return;
    drawPolygon(eCtx, width, height, poly);
    eCtx.fillStyle = 'rgba(62, 58, 52, 0.34)';
    eCtx.fill();
    eCtx.strokeStyle = 'rgba(218, 184, 118, 0.48)';
    eCtx.lineWidth = 1.6;
    eCtx.stroke();
  });

  const cityHubs = [
    [-74, 40.7], [-87.6, 41.8], [-118.2, 34], [-99.1, 19.4],
    [-46.6, -23.5], [-58.4, -34.6], [-0.1, 51.5], [2.3, 48.8],
    [8.5, 47.3], [12.5, 41.9], [23.7, 37.9], [28.9, 41],
    [37.6, 55.7], [31.2, 30], [3.4, 6.5], [28, -26.2], [55.3, 25.2],
    [72.8, 19], [77.2, 28.6], [74.8, 34], [100.5, 13.7], [103.8, 1.3],
    [114.1, 22.3], [121.4, 31.2], [126.9, 37.5], [135.7, 35],
    [139.7, 35.6], [106.8, -6.2], [115.2, -8.4], [151.2, -33.8],
  ];

  cityHubs.forEach(([lng, lat]) => {
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    const glow = eCtx.createRadialGradient(x, y, 0.5, x, y, 13);
    glow.addColorStop(0, 'rgba(245, 215, 145, 0.78)');
    glow.addColorStop(0.35, 'rgba(205, 168, 98, 0.32)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    eCtx.fillStyle = glow;
    eCtx.beginPath();
    eCtx.arc(x, y, 13, 0, Math.PI * 2);
    eCtx.fill();
  });

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;

  return { albedoMap, roughnessMap, emissiveMap };
}
