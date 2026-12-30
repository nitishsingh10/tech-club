import * as THREE from 'three';

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum;
}

/**
 * Converts a grayscale heightfield [0..1] into a tangent-space normal DataTexture via 3x3 Sobel filter.
 */
function heightToNormalTexture(
  height: Float32Array,
  size: number,
  strength: number,
  repeat: [number, number]
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rain-slicked basalt courtyard slabs with recessed mortar seams, stone grain & wet puddles.
 */
export function createBasaltTextures(repeat: [number, number] = [14, 14]) {
  const size = 512;
  const height = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  const tiles = 4;
  const tileSize = size / tiles;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const row = Math.floor(y / tileSize);
      const shiftedX = (x + (row % 2 === 1 ? tileSize * 0.5 : 0)) % size;
      const lx = shiftedX % tileSize;
      const ly = y % tileSize;

      const edgeDist = Math.min(lx, tileSize - lx, ly, tileSize - ly);
      const seam = edgeDist < 3.5 ? edgeDist / 3.5 : 1.0;

      // Subtle wet slate variation (no harsh black/white noise speckles)
      const grain = fbm2D(x * 0.04, y * 0.04, 4);
      const micro = fbm2D(x * 0.12, y * 0.12, 2);
      const puddleNoise = fbm2D(x * 0.015 + 12.3, y * 0.015 + 4.7, 3);
      const wetFactor = Math.max(0, Math.min(1, (puddleNoise - 0.48) * 3.2));

      const h = seam * (0.68 + grain * 0.22 + micro * 0.08);
      height[idx] = h;

      // Rich charcoal-slate tones
      const base = (32 + grain * 14) * (1 - wetFactor * 0.28);
      const cIdx = idx * 4;
      colorData[cIdx] = Math.round(base * 0.9 * (0.55 + 0.45 * seam));
      colorData[cIdx + 1] = Math.round(base * 0.96 * (0.55 + 0.45 * seam));
      colorData[cIdx + 2] = Math.round((base + 8) * (0.55 + 0.45 * seam));
      colorData[cIdx + 3] = 255;

      // Smooth wet sheen transition (65..175 instead of extreme mirror speckles)
      const roughVal = Math.round(170 - wetFactor * 105 + micro * 18);
      roughData[cIdx] = roughVal;
      roughData[cIdx + 1] = roughVal;
      roughData[cIdx + 2] = roughVal;
      roughData[cIdx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);

  [map, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    t.needsUpdate = true;
  });

  const normalMap = heightToNormalTexture(height, size, 1.35, repeat);
  return { map, normalMap, roughnessMap };
}

/**
 * Chiseled ashlar granite blocks with moss hints in crevices for walls & cliff monuments.
 */
export function createAshlarStonePBR(repeat: [number, number] = [4, 2]) {
  const size = 256;
  const height = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  const rows = 4;
  const cols = 3;
  const rowH = size / rows;
  const colW = size / cols;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const r = Math.floor(y / rowH);
      const sx = (x + (r % 2 === 1 ? colW * 0.5 : 0)) % size;
      const lx = sx % colW;
      const ly = y % rowH;
      const edge = Math.min(lx, colW - lx, ly, rowH - ly);
      const bevel = Math.min(1, edge / 5.0);

      const rock = fbm2D(x * 0.06, y * 0.06, 4);
      const moss = fbm2D(x * 0.03 + 7, y * 0.03 + 3, 3);
      height[idx] = bevel * (0.55 + rock * 0.45);

      const cIdx = idx * 4;
      const mossMix = edge < 7 && moss > 0.48 ? 0.55 : 0;
      const stone = 32 + rock * 28;
      colorData[cIdx] = Math.round(stone * (1 - mossMix) + 26 * mossMix);
      colorData[cIdx + 1] = Math.round((stone + 3) * (1 - mossMix) + 42 * mossMix);
      colorData[cIdx + 2] = Math.round((stone + 8) * (1 - mossMix) + 20 * mossMix);
      colorData[cIdx + 3] = 255;

      const rv = Math.round(180 + (1 - rock) * 55);
      roughData[cIdx] = rv;
      roughData[cIdx + 1] = rv;
      roughData[cIdx + 2] = rv;
      roughData[cIdx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  [map, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    t.needsUpdate = true;
  });

  const normalMap = heightToNormalTexture(height, size, 3.2, repeat);
  return { map, normalMap, roughnessMap };
}

/**
 * Charred cedar (Yakisugi) timber with realistic directional grain & plank normal relief.
 */
export function createTimberTexture() {
  const size = 256;
  const height = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const plankEdge = Math.min(x % 64, 64 - (x % 64));
      const plankBevel = Math.min(1, plankEdge / 3.0);
      const grain = fbm2D(x * 0.22, y * 0.025, 4);
      height[idx] = plankBevel * (0.45 + grain * 0.55);

      const cIdx = idx * 4;
      const v = (24 + grain * 24) * (0.45 + 0.55 * plankBevel);
      colorData[cIdx] = Math.round(v * 1.45);
      colorData[cIdx + 1] = Math.round(v * 0.92);
      colorData[cIdx + 2] = Math.round(v * 0.7);
      colorData[cIdx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 2.4, [1, 1]);
  return { map, normalMap };
}

/**
 * Japanese Kawara curved ceramic roof tile PBR maps (clean satin charcoal slate, no aliasing noise).
 */
export function createKawaraRoofPBR(repeat: [number, number] = [5, 3]) {
  const size = 256;
  const height = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  const cols = 10;
  const rows = 8;
  const colW = size / cols;
  const rowH = size / rows;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const u = (x % colW) / colW;
      const v = (y % rowH) / rowH;

      const barrel = Math.sin(u * Math.PI) * 0.65;
      const lap = v < 0.12 ? v / 0.12 : 1.0 - v * 0.18;
      height[idx] = barrel * lap;

      const cIdx = idx * 4;
      const shade = 24 + height[idx] * 14;
      colorData[cIdx] = Math.round(shade * 0.94);
      colorData[cIdx + 1] = Math.round(shade * 0.98);
      colorData[cIdx + 2] = Math.round(shade * 1.12);
      colorData[cIdx + 3] = 255;

      const rv = 128;
      roughData[cIdx] = rv;
      roughData[cIdx + 1] = rv;
      roughData[cIdx + 2] = rv;
      roughData[cIdx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  [map, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    t.needsUpdate = true;
  });

  const normalMap = heightToNormalTexture(height, size, 1.1, repeat);
  return { map, normalMap, roughnessMap };
}

/**
 * Generates rocky strata & forest floor normal map so mountains never look like smooth clay.
 */
export function createTerrainNormalMap(repeat: [number, number] = [28, 28]) {
  const size = 256;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n1 = fbm2D(x * 0.05, y * 0.05, 4);
      const ridge = 1 - Math.abs(fbm2D(x * 0.08 + 4, y * 0.08 + 2, 3) * 2 - 1);
      height[y * size + x] = n1 * 0.6 + ridge * 0.4;
    }
  }
  return heightToNormalTexture(height, size, 3.0, repeat);
}

/**
 * Feather barbule normal map so the Garuda Eagle's wings catch light realistically.
 */
export function createFeatherNormalMap() {
  const size = 256;
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size - 0.5;
      const v = y / size;
      // Central quill + chevron barbules
      const quill = Math.exp(-Math.abs(u) * 42) * 0.8;
      const barb = Math.sin((Math.abs(u) * 28 - v * 16) * Math.PI) * 0.35;
      height[y * size + x] = 0.5 + quill + barb * (1 - Math.abs(u) * 1.6);
    }
  }

  return heightToNormalTexture(height, size, 2.2, [1, 1]);
}

/**
 * Generates realistic Full Moon albedo & crater normal textures (lunar maria + craters + rays).
 */
export function createFullMoonTextures() {
  const size = 512;
  const height = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);

  // Pre-seed prominent lunar craters
  const craters: { cx: number; cy: number; r: number; depth: number }[] = [];
  for (let i = 0; i < 42; i++) {
    craters.push({
      cx: hash2D(i, 1.3) * size,
      cy: hash2D(i, 4.7) * size,
      r: 8 + Math.pow(hash2D(i, 9.1), 2) * 38,
      depth: 0.14 + hash2D(i, 6.2) * 0.24,
    });
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      // Large-scale lunar maria (dark basaltic plains)
      const maria = fbm2D(x * 0.011 + 2.5, y * 0.011 + 6.1, 5);
      const detail = fbm2D(x * 0.06, y * 0.06, 3);
      let h = 0.55 + maria * 0.28 + detail * 0.14;

      for (let c = 0; c < craters.length; c++) {
        const cr = craters[c];
        const d = Math.hypot(x - cr.cx, y - cr.cy) / cr.r;
        if (d < 1.25) {
          if (d < 0.82) {
            h -= (1 - (d / 0.82) * (d / 0.82)) * cr.depth;
          } else {
            // Raised crater rim
            const rim = 1 - Math.abs(d - 0.96) / 0.28;
            h += Math.max(0, rim) * cr.depth * 0.55;
          }
        }
      }

      height[idx] = Math.max(0, Math.min(1, h));

      const mareMask = Math.max(0, Math.min(1, (maria - 0.36) * 2.1));
      const lum = 158 + mareMask * 72 + (height[idx] - 0.5) * 48;
      const cIdx = idx * 4;
      colorData[cIdx] = Math.min(255, Math.round(lum * 1.0));
      colorData[cIdx + 1] = Math.min(255, Math.round(lum * 0.98));
      colorData[cIdx + 2] = Math.min(255, Math.round(lum * 0.93));
      colorData[cIdx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 2.5, [1, 1]);
  return { map, normalMap };
}

/**
 * Alpha-cutout botanical Pine Needle cluster card (eliminates cartoonish cone trees!).
 */
export function createPineBranchTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Woody central twigs
  ctx.strokeStyle = '#2d1e14';
  ctx.lineCap = 'round';
  const drawTwig = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  drawTwig(256, 495, 256, 70, 9);
  drawTwig(256, 390, 95, 240, 5);
  drawTwig(256, 365, 415, 220, 5);
  drawTwig(256, 260, 120, 145, 4);
  drawTwig(256, 235, 390, 130, 4);

  // Hundreds of organic individual pine needles
  for (let i = 0; i < 950; i++) {
    const t = i / 950;
    const branchPick = i % 5;
    let bx = 256;
    let by = 460 - t * 380;
    if (branchPick === 1) {
      bx = 256 - t * 160;
      by = 390 - t * 150;
    } else if (branchPick === 2) {
      bx = 256 + t * 160;
      by = 365 - t * 145;
    } else if (branchPick === 3) {
      bx = 256 - t * 135;
      by = 260 - t * 115;
    } else if (branchPick === 4) {
      bx = 256 + t * 135;
      by = 235 - t * 105;
    }

    const angle = -Math.PI / 2 + (hash2D(i, 3.1) - 0.5) * 2.1;
    const len = 26 + hash2D(i, 7.4) * 34;
    const shade = hash2D(i, 9.2);
    ctx.strokeStyle =
      shade > 0.6
        ? '#263b21'
        : shade > 0.25
          ? '#1a2b18'
          : '#111d11';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx + (hash2D(i, 1.1) - 0.5) * 14, by + (hash2D(i, 2.2) - 0.5) * 14);
    ctx.lineTo(bx + Math.cos(angle) * len, by + Math.sin(angle) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Alpha-cutout Japanese Crimson Maple (Momiji) foliage card.
 */
export function createMapleBranchTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#2c1816';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 490);
  ctx.quadraticCurveTo(240, 310, 265, 110);
  ctx.moveTo(250, 340);
  ctx.lineTo(105, 215);
  ctx.moveTo(255, 290);
  ctx.lineTo(405, 195);
  ctx.stroke();

  // Draw crisp 5-lobed Japanese maple leaves
  const drawLeaf = (cx: number, cy: number, r: number, rot: number, color: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    const lobes = 5;
    for (let k = 0; k < lobes; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.52;
      const tipR = r * (k === 2 ? 1.15 : k === 1 || k === 3 ? 0.95 : 0.7);
      ctx.lineTo(Math.cos(a - 0.16) * r * 0.28, Math.sin(a - 0.16) * r * 0.28);
      ctx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
      ctx.lineTo(Math.cos(a + 0.16) * r * 0.28, Math.sin(a + 0.16) * r * 0.28);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const palette = ['#881337', '#9f1239', '#be123c', '#6b1229', '#7f1d1d'];
  for (let i = 0; i < 115; i++) {
    const cx = 90 + hash2D(i, 4.1) * 332;
    const cy = 75 + hash2D(i, 8.7) * 340;
    const dist = Math.hypot((cx - 256) * 0.95, (cy - 245) * 1.05);
    if (dist > 195) continue;
    const r = 18 + hash2D(i, 2.3) * 16;
    const rot = (hash2D(i, 5.5) - 0.5) * Math.PI * 2;
    const col = palette[i % palette.length];
    drawLeaf(cx, cy, r, rot, col);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Soft drifting valley mist texture.
 */
export function createMistTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x / size - 0.5) * 2;
      const dy = (y / size - 0.5) * 2;
      const radial = Math.max(0, 1 - Math.hypot(dx, dy));
      const cloud = fbm2D(x * 0.025 + 3, y * 0.025 + 9, 4);
      const alpha = Math.pow(radial, 1.7) * cloud * 210;
      const idx = (y * size + x) * 4;
      img.data[idx] = 215;
      img.data[idx + 1] = 220;
      img.data[idx + 2] = 235;
      img.data[idx + 3] = Math.min(255, Math.round(alpha));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShojiTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fff2d6');
  grad.addColorStop(0.6, '#fde2b2');
  grad.addColorStop(1, '#f3c683');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 200; i++) {
    ctx.beginPath();
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 24);
    ctx.stroke();
  }

  ctx.fillStyle = '#281811';
  const cols = 4;
  const rows = 6;
  const bar = 10;
  for (let c = 0; c <= cols; c++) {
    const x = (c * (512 - bar)) / cols;
    ctx.fillRect(x, 0, bar, 512);
  }
  for (let r = 0; r <= rows; r++) {
    const y = (r * (512 - bar)) / rows;
    ctx.fillRect(0, y, 512, bar);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createTatamiTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7b7a4a';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,245,190,0.08)' : 'rgba(20,25,10,0.12)';
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.fillStyle = '#192238';
  ctx.fillRect(0, 0, 512, 20);
  ctx.fillRect(0, 492, 512, 20);
  ctx.fillRect(250, 0, 12, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCodeScreenTexture(accent = '#FDE68A', title = 'PWIOI // DOJO_KATA.cpp') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070c17';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = accent;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(title, 16, 22);

  const lines = [
    '#include <bits/stdc++.h>',
    'using namespace pwioi::dojo;',
    '',
    'template <typename Kata>',
    'auto solve_arena(vector<int>& nodes) {',
    '  priority_queue<pair<long, int>> pq;',
    '  for (auto& edge : graph.mst()) {',
    '    if (edge.weight < INF) relax(edge);',
    '  }',
    '  return rank::BLACK_BELT;',
    '}',
    '// STATUS: ALL 128 TEST CASES PASSED [0.04ms]',
  ];

  lines.forEach((line, idx) => {
    const y = 62 + idx * 21;
    ctx.fillStyle = idx === lines.length - 1 ? '#34d399' : idx % 3 === 0 ? accent : '#cbd5e1';
    ctx.font = '13px monospace';
    ctx.fillText(line, 18, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createDojoBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1412';
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 720);

  const grad = ctx.createLinearGradient(0, 50, 0, 718);
  grad.addColorStop(0, '#f5ebd6');
  grad.addColorStop(1, '#e4d3b0');
  ctx.fillStyle = grad;
  ctx.fillRect(42, 48, 428, 672);

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(340, 580, 74, 74);
  ctx.fillStyle = '#fef2f2';
  ctx.font = 'bold 22px serif';
  ctx.textAlign = 'center';
  ctx.fillText('PWIOI', 377, 625);

  ctx.fillStyle = '#171717';
  ctx.font = 'bold 144px serif';
  ctx.fillText('道', 256, 240);
  ctx.fillText('場', 256, 410);

  ctx.fillStyle = '#9a3412';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('CODING DOJO', 256, 505);

  ctx.fillStyle = '#44403c';
  ctx.font = '20px monospace';
  ctx.fillText('DISCIPLINE // CODE // HONOR', 256, 548);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
