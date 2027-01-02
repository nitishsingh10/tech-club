import { RockField } from './rockField';
import type { Roof } from './traversal';
import { impacts } from './wind';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function randomStream(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

// Static pieces share one draw call per finish, including the tiny roof fittings.
export class Site {
  demo = 0;
  readonly rocks = new RockField();
  readonly roofs: Roof[] = [];
  readonly climbable = new Set<number[]>();
  readonly scene = new T.Scene();
  readonly clock = { value: 0 };
  readonly ripples = impacts();
  readonly lamps: T.Vector3[] = [];
  readonly accents = new Map<T.Vector3, T.Color>();
  lamp(x: number, y: number, z: number, color = 0xff8c35) {
    const point = new T.Vector3(x, y, z);
    this.lamps.push(point);
    this.accents.set(point, new T.Color(color));
    return point;
  }
  readonly updates: ((t: number) => void)[] = [];
  readonly textures = new Map<string, T.Texture>();
  private batches = new Map<T.Material, T.BufferGeometry[]>();
  readonly upper: [number, number, number, number][][] = [[], []];
  readonly walls: [number, number, number, number][] = [];
  random = randomStream(5145);

  map(key: string) {
    if (!this.textures.has(key)) {
      const tex = new T.TextureLoader().load('/materials/' + key + '.webp', () => {
        if (key === 'pine' || key === 'oak') this.scene.userData.refreshShadows = true;
      });
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.anisotropy = 4;
      if (!key.endsWith('-normal') && !key.endsWith('-rough')) tex.colorSpace = T.SRGBColorSpace;
      this.textures.set(key, tex);
    }
    return this.textures.get(key)!;
  }
  finish(only?: T.Material) {
    for (const [material, geometries] of this.batches) {
      if (only && only !== material) continue;
      const geo = mergeGeometries(geometries);
      const mesh = new T.Mesh(geo, material);
      mesh.castShadow =
        material instanceof T.MeshPhongMaterial || material instanceof T.MeshStandardMaterial;
      mesh.receiveShadow = mesh.castShadow;
      this.scene.add(mesh);
      geometries.forEach((g) => g.dispose());
    }
    if (only) this.batches.delete(only);
    else this.batches.clear();
  }
  add(g: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
    if (!this.batches.has(material)) this.batches.set(material, []);
    // Keep grain running with the timber and preserve texel density on long beams.
    if (
      g instanceof T.BoxGeometry &&
      ((material instanceof T.MeshStandardMaterial && material.map === this.red.map) ||
        material === this.timber ||
        material === this.tile ||
        material === this.stone ||
        material === this.indigo)
    ) {
      const { width: w, height: h, depth: d } = g.parameters;
      const uv = g.attributes.uv;
      const perSide = [h * d, h * d, w * d, w * d, w * h, w * h];
      const faceSize = [d, d, w, w, w, w];
      for (let i = 0; i < uv.count; i++) {
        const side = Math.floor(i / (uv.count / 6));
        const u = uv.getX(i),
          v = uv.getY(i);
        const scale = material === this.stone ? 1.5 : 2;
        if (g.parameters.widthSegments > 1) uv.setXY(i, v, (u * w) / scale);
        else if (w > h || d > h)
          uv.setXY(i, (v * perSide[side]) / faceSize[side] / scale, (u * faceSize[side]) / scale);
        else uv.setXY(i, (u * faceSize[side]) / scale, (v * perSide[side]) / faceSize[side] / scale);
      }
    }
    g.translate(x, y, z);
    this.batches.get(material)!.push(g.index ? g.toNonIndexed() : g);
  }
  box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0, ry = 0) {
    const g = new T.BoxGeometry(w, h, d);
    g.rotateZ(rz).rotateY(ry);
    this.add(g, m, x, y, z);
  }
  cylinder(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    n = 12,
    tilt = 0,
  ) {
    this.add(new T.CylinderGeometry(top, r, h, n).rotateZ(tilt), m, x, y, z);
  }
  beam(m: T.Material, a: T.Vector3, b: T.Vector3, r: number, r2 = r, n = 7) {
    const delta = b.clone().sub(a);
    const mid = a.clone().lerp(b, 0.5);
    const geo = new T.CylinderGeometry(r2, r, delta.length(), n, 1, r2 < 0.12);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()));
    this.add(geo, m, mid.x, mid.y, mid.z);
  }
  block(x: number, z: number, w: number, d: number, climbable = false) {
    this.walls.push([x - w / 2 - 0.3, x + w / 2 + 0.3, z - d / 2 - 0.3, z + d / 2 + 0.3]);
    if (climbable) this.climbable.add(this.walls[this.walls.length - 1]);
  }
  // Ambient occlusion contacts for posts, lanterns, boulders and foundations.
  contact(x: number, z: number, w: number, d = w, y = 0.012) {
    this.add(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), this.shadow, x, y, z);
  }
  glow(x: number, y: number, z: number, size: number, color = '#ff7b29', opacity = 0.58) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: this.soft,
        color,
        blending: T.AdditiveBlending,
        opacity,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    this.scene.add(sprite);
  }
  soft = paint(128, (ctx, n) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.17, '#ffffff99');
    g.addColorStop(0.55, '#ffffff20');
    g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, n, n);
  });
  shadow = new T.MeshBasicMaterial({
    map: this.soft,
    color: 0x000000,
    transparent: true,
    depthWrite: false,
  });
  stone = new T.MeshPhongMaterial({
    map: this.map('dark_rock_02'),
    normalMap: this.map('dark_rock_02-normal'),
    normalScale: new T.Vector2(0.47, 0.47),
    color: 0xaaaeb7,
    specular: 0x333b44,
    shininess: 28,
  });
  rock = new T.MeshPhongMaterial({
    map: this.map('mossy_rock'),
    color: 0x656d6b,
    shininess: 10,
    specular: 0x030404,
  });
  lacquer(tint: T.Color) {
    return new T.MeshStandardMaterial({
      map: this.map('wood_table_001'),
      color: tint,
      normalMap: this.map('wood_table_001-normal'),
      normalScale: new T.Vector2(1.55, 1.55),
      roughnessMap: this.map('wood-rough'),
      roughness: 0.82,
      metalness: 0.09,
    });
  }
  red = this.lacquer(new T.Color(6.35, 1.05, 0.76));
  indigo = this.lacquer(new T.Color(0.21, 2.9, 14));
  timber = new T.MeshStandardMaterial({
    map: this.map('japanese_cedar_bark'),
    color: 0xb49684,
    roughness: 0.71,
    normalMap: this.map('wood_table_001-normal'),
  });
  metal(color: number, metalness: number, roughness: number) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness: Math.min(1, roughness * 1.48),
      normalMap: this.map('dark_rock_02-normal'),
      roughnessMap: this.map('wood-rough'),
      normalScale: new T.Vector2(0.14, 0.14),
    });
  }
  iron = this.metal(0x242227, 0.63, 0.37);
  tile = this.metal(0x233341, 0.33, 0.44);
  brass = this.metal(0xd7a355, 0.7, 0.32);
  cord = new T.MeshPhongMaterial({ color: 0xbf8745, map: this.map('mossy_rock') });
  ivory = new T.MeshPhongMaterial({ color: 0xe3decd, side: T.DoubleSide });
  paper = new T.MeshBasicMaterial({
    color: new T.Color(4, 1.94, 0.68),
    map: paint(256, (c, n) => {
      const g = c.createLinearGradient(0, 0, 0, n);
      g.addColorStop(0, '#c25a1e');
      g.addColorStop(0.3, '#fff3c2');
      g.addColorStop(0.6, '#fff7d2');
      g.addColorStop(1, '#ba4d1a');
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
      const fibre = randomStream(814);
      for (let i = 0; i < 3200; i++) {
        c.fillStyle = i % 3 ? '#e49b5118' : '#653f2819';
        c.fillRect(fibre() * n, fibre() * n, 1 + fibre() * 4, 0.4 + fibre());
      }
      c.fillStyle = '#49160038';
      for (let i = 0; i < n; i += 13) c.fillRect(0, i, n, 1.5);
    }),
  });
  bluePaper = new T.MeshBasicMaterial({ map: this.paper.map, color: new T.Color(0.25, 1.74, 5.8) });
  light = new T.MeshBasicMaterial({ color: new T.Color(4, 2.91, 1.45) });
  ember = new T.MeshBasicMaterial({ color: new T.Color(3.7, 0.11, 0.035) });
}

export function paint(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = size;
  draw(surface.getContext('2d')!, size);
  const tex = new T.CanvasTexture(surface);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Bake the fittings per finish in local coordinates, keeping the head and body articulated.
export function batch(s: Site, draw: () => void) {
  const start = s.scene.children.length;
  draw();
  s.finish();
  const group = new T.Group();
  group.add(...s.scene.children.slice(start));
  return group;
}
