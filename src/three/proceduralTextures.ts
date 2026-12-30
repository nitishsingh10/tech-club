import * as THREE from 'three';

/**
 * Creates a dark architectural basalt courtyard tile texture (color + bump + roughness)
 * for realistic reflections and surface micro-detail under spotlights.
 */
export function createBasaltTextures() {
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base deep slate
  cCtx.fillStyle = '#111622';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, size, size);

  // Subtle stone grain speckle
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 2.2 + 0.5;
    const v = 14 + Math.floor(Math.random() * 20);
    cCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
    cCtx.fillRect(x, y, r, r);

    const rv = 55 + Math.floor(Math.random() * 75);
    rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rCtx.fillRect(x, y, r * 1.5, r * 1.5);
  }

  // Architectural slab grid seams
  cCtx.strokeStyle = '#070a10';
  cCtx.lineWidth = 4;
  rCtx.strokeStyle = '#d0d0d0';
  rCtx.lineWidth = 4;
  const step = size / 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    cCtx.beginPath();
    cCtx.moveTo(p, 0);
    cCtx.lineTo(p, size);
    cCtx.moveTo(0, p);
    cCtx.lineTo(size, p);
    cCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(p, 0);
    rCtx.lineTo(p, size);
    rCtx.moveTo(0, p);
    rCtx.lineTo(size, p);
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  [map, roughnessMap].forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.anisotropy = 8;
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, roughnessMap };
}

/**
 * Generates dark charred-cedar (Yakisugi) timber texture for the Coding Dojo.
 */
export function createTimberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#241712';
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const w = 1 + Math.random() * 3;
    const shade = 20 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${shade + 14}, ${shade + 4}, ${shade})`;
    ctx.fillRect(x, 0, w, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates Japanese Shoji translucent lattice paper texture.
 */
export function createShojiTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm rice paper background
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fff2d6');
  grad.addColorStop(0.6, '#fde2b2');
  grad.addColorStop(1, '#f3c683');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle paper fibers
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

  // Dark kumiko cedar lattice frame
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

/**
 * Generates woven Tatami mat texture for inside the Coding Dojo.
 */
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

  // Dark indigo fabric borders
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

/**
 * Generates glowing holographic terminal code texture for Dojo monitors & Gateway displays.
 */
export function createCodeScreenTexture(accent = '#38bdf8', title = 'PWIOI // DOJO_KATA.cpp') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070c17';
  ctx.fillRect(0, 0, 512, 320);

  // Header bar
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

/**
 * Generates Dojo calligraphy wall scroll texture.
 */
export function createDojoBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  // Dark silk border
  ctx.fillStyle = '#1b1412';
  ctx.fillRect(0, 0, 512, 768);

  // Gold inner frame
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 720);

  // Parchment core
  const grad = ctx.createLinearGradient(0, 50, 0, 718);
  grad.addColorStop(0, '#f5ebd6');
  grad.addColorStop(1, '#e4d3b0');
  ctx.fillStyle = grad;
  ctx.fillRect(42, 48, 428, 672);

  // Red Hanko seal
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(340, 580, 74, 74);
  ctx.fillStyle = '#fef2f2';
  ctx.font = 'bold 22px serif';
  ctx.textAlign = 'center';
  ctx.fillText('PWIOI', 377, 625);

  // Kanji & Typography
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
