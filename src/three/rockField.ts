import type { BufferGeometry } from 'three';

// Bake the exposed rock surfaces once in world space. The walking loop can
// then test the player's footprint without raycasting every individual stone.
const resolution = 16;
const width = 50 * resolution;
const length = 46 * resolution;
export class RockField {
  private heights = new Float32Array(width * length);
  add(g: BufferGeometry) {
    const p = g.attributes.position,
      ix = g.index;
    const x = (i: number) => (p.getX(i) + 25) * resolution;
    const z = (i: number) => (p.getZ(i) + 25) * resolution;
    for (let i = 0; i < (ix?.count ?? p.count); i += 3) {
      const a = ix ? ix.getX(i) : i,
        b = ix ? ix.getX(i + 1) : i + 1,
        c = ix ? ix.getX(i + 2) : i + 2;
      if (Math.max(p.getY(a), p.getY(b), p.getY(c)) < 0.06) continue;
      const ax = x(a),
        az = z(a),
        bx = x(b),
        bz = z(b),
        cx = x(c),
        cz = z(c);
      const u = bx - ax,
        v = bz - az,
        r = cx - ax,
        s = cz - az;
      const det = u * s - v * r;
      if (det >= -1e-7) continue; // Only upward-facing triangles.
      const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        right = Math.min(width - 1, Math.max(ax, bx, cx));
      const far = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
        near = Math.min(length - 1, Math.max(az, bz, cz));
      for (let j = far; j <= near; j++)
        for (let k = left; k <= right; k++) {
          const m = ((k - ax) * s - (j - az) * r) / det,
            n = (u * (j - az) - v * (k - ax)) / det;
          if (m < 0 || n < 0 || m + n > 1) continue;
          const y = (1 - m - n) * p.getY(a) + m * p.getY(b) + n * p.getY(c);
          const index = j * width + k;
          this.heights[index] = Math.max(this.heights[index], y);
        }
    }
  }
  height(x: number, z: number) {
    const a = Math.round((x + 25) * resolution),
      b = Math.round((z + 25) * resolution);
    if (a < 2 || b < 2 || a >= width - 2 || b >= length - 2) return 0;
    const k = b * width + a,
      h = this.heights;
    return Math.max(h[k], h[k + 2], h[k - 2], h[k + width * 2], h[k - width * 2]);
  }
}
