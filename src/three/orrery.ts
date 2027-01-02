import * as T from 'three';
import { Site, paint } from './build';
const tau = Math.PI * 2;
const sides = [-1, 1];

// A brass armillary with a fixed meridian and eight moving planets.
export function orrery(s: Site, x: number, z: number) {
  const y = 2.36;
  const gold = s.metal(0xf3b45b, 0.53, 0.27);
  gold.emissive.set(0x482408);
  const jade = s.metal(0x146566, 0.32, 0.32);
  const warm = new T.MeshBasicMaterial({ color: new T.Color(2.7, 1.45, 0.42) });
  const ring = (r: number, t: number, mat: T.Material, at: number, tilt = 0) => {
    s.add(new T.TorusGeometry(r, t, 8, 108).rotateX(tilt), mat, x, at, z);
  };
  s.block(x, z, 2.46, 2.46);
  s.block(x, z + 1.55, 2.18, 0.21);
  s.contact(x, z, 5.7, 5.7, 0.132);
  for (const radius of [1.39, 1.45, 1.9, 1.925]) ring(radius, 0.01, gold, 0.139, tau / 4);
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72;
    s.box(
      gold,
      x + Math.sin(a) * 1.54,
      0.138,
      z + Math.cos(a) * 1.54,
      0.017,
      0.012,
      i % 6 ? 0.075 : 0.195,
      0,
      a,
    );
  }
  for (const [r, h, bottom, top, m] of [
    [1.22, 0.13, 0.125, 1.18, s.stone],
    [1.18, 0.045, 0.25, 1.18, gold],
    [1.13, 0.085, 0.29, 1.07, s.iron],
    [1.03, 0.46, 0.375, 0.93, jade],
    [1.08, 0.035, 0.805, 1.08, warm],
    [1.15, 0.089, 0.84, 1.2, s.iron],
    [1.21, 0.038, 0.93, 1.21, gold],
    [1.18, 0.077, 0.968, 1.15, s.iron],
    [0.29, 0.21, 1.045, 0.2, gold],
    [0.29, 0.15, 1.255, 0.29, s.iron],
    [0.114, 0.81, 1.4, 0.055, jade],
  ] as const)
    s.cylinder(m, x, bottom + h / 2, z, r, h, top, 64);
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52;
    s.box(
      i % 4 ? s.iron : gold,
      x + Math.sin(a) * 1.03,
      0.592,
      z + Math.cos(a) * 1.03,
      0.057,
      0.424,
      0.07,
      0,
      a,
    );
  }
  for (const r of [0.57, 0.88, 0.98, 1.1]) ring(r, 0.012, gold, 1.05, tau / 4);
  // Engine-turned enamel chapter ring and a pair of bronze trunnions.
  const enamel = paint(1536, (c, n) => {
    c.translate(n / 2, n / 2);
    c.fillStyle = '#08272a';
    c.fillRect(-n / 2, -n / 2, n, n);
    c.strokeStyle = '#bd8842';
    for (const radius of [689, 696, 748, 764]) {
      c.beginPath();
      c.arc(0, 0, radius, 0, tau);
      c.stroke();
    }
    c.fillStyle = '#ffe5a0';
    c.font = 'bold 37px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const hours = 'XII I II III IV V VI VII VIII IX X XI'.split(' ');
    for (let i = 0; i < 360; i++) {
      c.fillRect(-1, -764, i % 5 ? 1.6 : 3, i % 5 ? 9 : 17);
      if (i % 30 === 0) c.fillText(hours[i / 30], 0, -722);
      if (i % 30 === 15) {
        c.save();
        c.translate(0, -722);
        c.rotate(Math.PI / 4);
        c.fillRect(-5, -5, 10, 10);
        c.restore();
      }
      c.rotate(tau / 360);
    }
  });
  enamel.anisotropy = 4;
  const dialMat = new T.MeshPhongMaterial({
    map: enamel,
    emissiveMap: enamel,
    emissive: 0x886438,
    side: T.DoubleSide,
  });
  s.add(new T.RingGeometry(1.288, 1.44, 160), dialMat, x, y, z);
  for (const r of [1.285, 1.44]) ring(r, 0.022, gold, y);
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48;
    s.add(
      new T.SphereGeometry(j % 4 ? 0.012 : 0.031, 10, 8),
      gold,
      x + Math.sin(a) * 1.444,
      y + Math.cos(a) * 1.444,
      z,
    );
  }
  for (const side of sides) {
    const xx = x + side * 1.145;
    s.cylinder(jade, xx, 1.63, z, 0.067, 1.17, 0.045, 16);
    for (const h of [1.08, 1.16, 1.96, 2.03]) s.cylinder(gold, xx, h, z, 0.093, 0.056, 0.082, 24);
    s.cylinder(gold, x + side * 1.275, y, z, 0.046, 0.53, 0.046, 20, Math.PI / 2);
    s.add(new T.SphereGeometry(0.106, 20, 12), gold, xx, y, z);
    s.add(new T.SphereGeometry(0.047, 16, 12), jade, xx, y, z + 0.092);
  }
  // Meshing 48 and 18 tooth wheels have equal pitch and opposite rotations.
  const wheel = (teeth: number, dx: number, dz: number, offset: number) => {
    const outline = new T.Shape();
    const radius = teeth * 0.0095;
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i * tau) / (teeth * 4);
      const r = radius + (i % 4 === 1 || i % 4 === 2 ? 0.011 : -0.011);
      const u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      if (i === 0) outline.moveTo(u, v);
      else outline.lineTo(u, v);
    }
    outline.closePath();
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const hole = new T.Path();
      hole.absarc(Math.cos(a) * radius * 0.67, Math.sin(a) * radius * 0.67, radius * 0.193, 0, tau, true);
      outline.holes.push(hole);
    }
    const geo = new T.ExtrudeGeometry(outline, {
      depth: 0.028,
      bevelSize: 0.002,
      bevelThickness: 0.003,
      bevelSegments: 1,
      curveSegments: 6,
    });
    const mesh = new T.Mesh(geo.rotateX(-Math.PI / 2), teeth === 48 ? s.brass : gold);
    mesh.position.set(x + dx, 1.08, z + dz);
    s.scene.add(mesh);
    s.updates.push((t) => (mesh.rotation.y = offset + t * (teeth === 48 ? 0.135 : -0.36)));
    if (teeth !== 48) {
      s.cylinder(s.iron, x + dx, 1.1, z + dz, 0.057, 0.085, 0.057, 20);
      s.cylinder(gold, x + dx, 1.15, z + dz, 0.032, 0.023, 0.032, 8);
    }
  };
  wheel(48, 0, 0, 0);
  for (let i = 0; i < 6; i++)
    wheel(18, 0.627 * Math.cos((i * tau) / 6), 0.627 * Math.sin((i * tau) / 6), tau / 36);
  for (let i = 0; i < 96; i++) {
    const a = (i * tau) / 96;
    s.box(
      i % 4 ? s.brass : gold,
      x + Math.sin(a) * 0.96,
      1.056,
      z + Math.cos(a) * 0.96,
      0.012,
      0.012,
      i % 4 ? 0.074 : 0.18,
      0,
      a,
    );
  }
  for (const h of [1.38, 1.44, 1.77, 1.82, 1.87, 1.92]) s.cylinder(gold, x, h, z, 0.13, 0.032, 0.13, 40);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    s.cylinder(gold, x + 0.096 * Math.sin(a), 1.608, z + 0.096 * Math.cos(a), 0.013, 0.333, 0.01, 8);
  }
  s.add(new T.SphereGeometry(0.114, 24, 16), gold, x, 2.06, z);
  // Low gallery rail protects the drive and keeps the orbits visible up close.
  for (const sign of sides) {
    s.cylinder(s.iron, x + sign * 1.09, 0.32, z + 1.55, 0.049, 0.4);
    s.cylinder(gold, x + sign * 1.09, 0.153, z + 1.55, 0.093, 0.055);
  }
  s.box(gold, x, 0.51, z + 1.55, 2.24, 0.047, 0.056);
  for (let i = -5; i <= 5; i++) s.box(s.iron, x + i * 0.181, 0.51, z + 1.55, 0.046, 0.066, 0.074);
  // Orbital distances and speeds are compressed for the tabletop mechanism.
  const bodies = [
    ['Mercury', 0.31, 0.029, 0x9e8974, 0.72, 0.32],
    ['Venus', 0.397, 0.046, 0xe6b16a, 0.54, 2.37],
    ['Earth', 0.505, 0.057, 0x087fff, 0.41, 3.69],
    ['Mars', 0.61, 0.038, 0xc8512c, 0.32, 5.31],
    ['Jupiter', 0.774, 0.103, 0xe29a65, 0.193, 2.78],
    ['Saturn', 1.006, 0.081, 0xe3bd82, 0.122, 0.41],
    ['Uranus', 1.168, 0.053, 0x6ef0e2, 0.089, 1.12],
    ['Neptune', 1.269, 0.049, 0x3e71ee, 0.064, 5.29],
  ] as const;
  const sunMap = surfaceMap('Sun', 0xff9a25);
  const sun = new T.Mesh(
    new T.SphereGeometry(0.235, 48, 36),
    new T.MeshBasicMaterial({ map: sunMap, color: new T.Color(2.34, 1.45, 1) }),
  );
  sun.position.set(x, y, z);
  s.scene.add(sun);
  s.updates.push((t) => (sun.rotation.y = t * 0.086));
  s.glow(x, y, z + 0.165, 1.65, '#ffa437', 0.39);
  s.lamp(x, y + 1.54, z + 1.2, 0xffcb8a);
  const wire = s.metal(0xc38e48, 0.68, 0.3);
  wire.emissive.set(0x392008);
  const spheres = new T.SphereGeometry(1, 32, 24);
  for (const [i, [name, r, size, color, speed, phase]] of bodies.entries()) {
    const track = new T.Group();
    track.position.set(x, y, z);
    track.rotation.set(0.81 + i * 0.038, 0.05 * Math.cos(i * 2.3), 0.13);
    const circle = new T.TorusGeometry(r, 0.0057, 6, 120);
    s.add(circle.applyQuaternion(track.quaternion), wire, x, y, z);
    const arm = new T.Group();
    track.add(arm);
    const map = surfaceMap(name, color);
    const globe = new T.Mesh(
      spheres,
      new T.MeshStandardMaterial({
        map,
        roughness: 0.41,
        metalness: 0.12,
        emissiveMap: map,
        emissive: 0x687687,
      }),
    );
    globe.name = name;
    globe.scale.setScalar(size);
    globe.position.x = r;

    const socket = new T.Mesh(new T.CylinderGeometry(0.018, 0.024, 0.033, 12).rotateX(Math.PI / 2), gold);
    socket.position.set(r, 0, -size - 0.007);
    arm.add(socket);
    // Cancel the carrier's rotation so the painted poles and Saturn's
    // equatorial rings keep a steady axis throughout a revolution.
    const mount = new T.Group();
    mount.position.x = r;
    globe.position.x = 0;
    mount.add(globe);
    arm.add(mount);
    const inverseTrack = track.quaternion.clone().invert();
    s.scene.add(track);
    s.updates.push((t) => {
      arm.rotation.z = phase + t * speed;
      mount.quaternion.copy(arm.quaternion).invert().multiply(inverseTrack);
      globe.rotation.y = t * (0.4 + 0.031 * i);
    });
    if (name === 'Earth') {
      const lunar = new T.Group();
      lunar.position.x = r;
      const moon = new T.Mesh(spheres, new T.MeshPhongMaterial({ color: 0xe5dbc6 }));
      moon.position.x = 0.084;
      moon.scale.setScalar(0.014);
      lunar.add(moon);
      arm.add(lunar);
      s.updates.push((t) => (lunar.rotation.z = t * 1.75));
    }
    if (name === 'Saturn') {
      const rings = new T.Group();
      rings.rotation.set(1.17, 0.08, 0.41, 'ZXY');
      for (const [inner, outer, mat] of [
        [0.094, 0.115, s.brass],
        [0.119, 0.134, gold],
        [0.138, 0.143, wire],
      ] as const) {
        rings.add(new T.Mesh(new T.RingGeometry(inner, outer, 64), mat));
        rings.add(new T.Mesh(new T.RingGeometry(inner, outer, 64).rotateX(Math.PI), mat));
      }
      mount.add(rings);
    }
  }
}

// Seamless hand-coloured enamel. Sampling the unit sphere avoids a seam at
// the prime meridian and keeps the polar caps continuous as each globe turns.
function surfaceMap(body: string, tint: number) {
  return paint(body === 'Sun' ? 384 : 160, (c, n) => {
    const h = (c.canvas.height = n / 2);
    const pixels = c.createImageData(n, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < n; i++) {
        const longitude = (i * tau) / n,
          lat = (j * Math.PI) / h;
        const x = Math.cos(longitude) * Math.sin(lat),
          y = Math.cos(lat),
          z = Math.sin(longitude) * Math.sin(lat);
        let noise = 0;
        for (let k = 1; k < 7; k++) {
          const f = 3.2 * 2 ** k;
          noise +=
            (Math.sin(x * f + Math.cos(z * f * 1.23)) * Math.cos(y * f + Math.sin(x * f * 0.81))) / k;
        }
        let color = tint,
          light = 0.88 + 0.21 * noise;
        if (body === 'Sun') {
          const temp = noise + 0.54 * Math.sin(x * 44 + noise * 6) * Math.sin(y * 54);
          color = temp < -0.41 ? 0xff6010 : temp < 0.21 ? 0xff9924 : temp < 0.67 ? 0xffc64d : 0xffe895;
          light = 1;
        } else if (body === 'Jupiter' || body === 'Saturn' || body === 'Venus') {
          const latitude = y + 0.027 * noise;
          const band =
            Math.cos(latitude * 29) + 0.45 * Math.cos(latitude * 91) + 0.23 * Math.sin(latitude * 151);
          light = 0.93 + 0.17 * band;
          if (body === 'Jupiter') {
            if (band > 0.05) color = 0xffdcaf;
            if (z < 0 && Math.hypot((x + 0.22) * 0.56, latitude + 0.32) < 0.105) color = 0xab4825;
          }
        } else if (body === 'Earth') {
          color = noise > 0.28 ? 0x66985a : 0x0789f7;
          if (Math.abs(y) > 0.882 || Math.sin(z * 14 + noise * 4) * Math.sin(y * 31) > 0.79)
            color = 0xe7f4ee;
        } else if (body === 'Uranus' || body === 'Neptune')
          light = 0.89 + 0.084 * Math.sin(y * 26 + noise);
        const offset = (j * n + i) * 4;
        pixels.data[offset] = (color >> 16) * light;
        pixels.data[offset + 1] = ((color >> 8) & 255) * light;
        pixels.data[offset + 2] = (color & 255) * light;
        pixels.data[offset + 3] = 255;
      }
    c.putImageData(pixels, 0, 0);
  });
}
