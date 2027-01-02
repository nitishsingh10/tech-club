import { MathUtils, type PerspectiveCamera } from 'three';
import { halfDepth, halfWidth, rugs } from './floors';
import { garudaWidth } from './garudaHall';
import { clubZ, courtRadius, fireZ, forkZ, hallX, hallZ, pathRadius } from './layout';
import { plunge } from './waterfall';
import type { Walk } from './walk';

// Each material has four half-second strikes in steps.wav.
const surfaces = {
  stone: { offset: 0, gain: 0.34 },
  wood: { offset: 2, gain: 0.39 },
  gravel: { offset: 4, gain: 0.22 },
  carpet: { offset: 6, gain: 0.2 },
};

export function footing(x: number, z: number, floor: number) {
  if (z >= -4) return 'stone';
  if (z > -16) return 'wood';
  if (x < -24.8) return 'gravel';
  const u = Math.abs(x);
  const v = z - clubZ;
  if (u < halfWidth && Math.abs(v) < halfDepth) {
    if (floor === 2) return 'wood';
    const [w, d] = rugs[floor];
    return u < w / 2 && Math.abs(v) < d / 2 ? 'carpet' : 'wood';
  }
  if (u < 1.5 && v >= halfDepth && v < halfDepth + 3.41) return 'carpet';
  const dojo = x < 0;
  if (Math.abs(u - hallX) < (dojo ? 5 : garudaWidth / 2) && Math.abs(z - hallZ) < (dojo ? 3.95 : 4.25))
    return 'wood';

  // The dark inner court is still tile. Beyond it the garden borders
  // follow the same quarter-circle approach to each hall as the paving shader.
  if (u + Math.max(0, -z - 38) < 16 || (u < 2.7 && v > 0) || Math.hypot(u, z - fireZ) < courtRadius)
    return 'stone';
  const dx = u - (hallX - pathRadius);
  const dz = z - (forkZ - pathRadius);
  const sidePath =
    dx < 0
      ? Math.abs(z - forkZ)
      : dz < 0
        ? Math.hypot(u - hallX, Math.min(0, z - hallZ - 4))
        : Math.abs(Math.hypot(dx, dz) - pathRadius);
  return sidePath < 1.95 ? 'stone' : 'gravel';
}

async function createMix(context: AudioContext) {
  const [forest, falls, steps] = await Promise.all(
    ['/forest.mp3', '/sounds/waterfall.mp3', '/sounds/steps.wav'].map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Cannot load ' + url);
      return context.decodeAudioData(await response.arrayBuffer());
    }),
  );
  const master = new GainNode(context, { gain: 0 });
  master.connect(context.destination);
  const trees = new GainNode(context, { gain: 0.72 });
  const water = new GainNode(context, { gain: 0 });
  const filter = new BiquadFilterNode(context, { type: 'lowpass', Q: -3 });
  const direction = new StereoPannerNode(context);
  trees.connect(master);
  water.connect(filter).connect(direction).connect(master);
  function loop(buffer: AudioBuffer, output: AudioNode) {
    const source = new AudioBufferSourceNode(context, { buffer, loop: true });
    source.connect(output);
    source.start();
  }
  loop(forest, trees);
  loop(falls, water);
  return { master, trees, water, filter, direction, steps };
}

export class WorldAudio {
  private context?: AudioContext;
  private mix?: Awaited<ReturnType<typeof createMix>>;
  private enabled = false;
  private pauseTimer?: number;
  private variant = 0;
  private foot = 1;
  private lastX = NaN;
  private lastZ = NaN;
  private lastYaw = NaN;

  async setEnabled(enabled: boolean) {
    if (enabled) {
      const context = (this.context ??= new AudioContext());
      // Resume in the button gesture, before fetching any samples.
      await context.resume();
      if (!this.mix) this.mix = await createMix(context);
    }
    this.enabled = enabled;
    this.visibility();
  }

  visibility = () => {
    const context = this.context;
    if (!context || !this.mix) return;
    window.clearTimeout(this.pauseTimer);
    const active = this.enabled && !document.hidden;
    this.mix.master.gain.setTargetAtTime(active ? 1 : 0, context.currentTime, active ? 0.1 : 0.018);
    if (active) void context.resume();
    else this.pauseTimer = window.setTimeout(() => void context.suspend(), 120);
  };

  dispose() {
    window.clearTimeout(this.pauseTimer);
    void this.context?.close();
    this.context = this.mix = undefined;
    this.lastX = NaN;
    this.enabled = false;
  }

  // Excite the inharmonic modes of a bronze bell or the shorter brass catches.
  strike(bell: boolean, broken = false) {
    if (!this.enabled || !this.mix || !this.context || document.hidden) return;
    const ctx = this.context,
      t = ctx.currentTime;
    for (const [ratio, level, decay] of [
      [1, 0.085, 2.7],
      [2.61, 0.054, 1.85],
      [4.18, 0.024, 0.78],
      [7.13, 0.014, 0.32],
    ]) {
      const tone = new OscillatorNode(ctx, { frequency: ratio * (bell ? 416 : broken ? 133 : 682) });
      const amp = new GainNode(ctx, { gain: 0 });
      const end = t + decay * (bell ? 1 : 0.18);
      amp.gain.linearRampToValueAtTime(level, t + 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, end);
      tone.connect(amp).connect(this.mix.master);
      tone.start(t);
      tone.stop(end);
    }
  }

  update(camera: PerspectiveCamera, walk: Walk) {
    if (!this.enabled || !this.mix || !this.context || document.hidden) return;
    const { x, z } = camera.position;
    const yaw = camera.rotation.y;
    // Let Web Audio complete each fade while the listener is stationary.
    if (this.lastX === x && this.lastZ === z && this.lastYaw === yaw && !walk.footstep) return;
    this.lastX = x;
    this.lastZ = z;
    this.lastYaw = yaw;
    const dx = plunge.x - x,
      dz = plunge.y - z;
    const distance = Math.hypot(dx, dz);
    const near =
      (1 - MathUtils.smoothstep(distance, 4, 31)) *
      (walk.inCave ? 1 - 0.62 * MathUtils.smoothstep(x, 14, 21) : 1);
    // Project onto the listener's right vector. Leave some width even at the rail.
    const pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(4, distance);
    const { currentTime: now } = this.context;
    const { water, filter, direction, trees, master, steps } = this.mix;
    water.gain.setTargetAtTime(0.78 * near ** 2, now, 0.13);
    filter.frequency.setTargetAtTime(1300 + 14500 * near ** 2, now, 0.18);
    direction.pan.setTargetAtTime(pan * 0.72, now, 0.08);
    const material =
      walk.raised || walk.inObservatory || walk.inCave || (x > 6 && z > -16 && z < -10)
        ? 'stone'
        : footing(x, z, walk.floor);
    const inside = z < -16 && (material === 'wood' || (material === 'carpet' && z < clubZ + halfDepth));
    trees.gain.setTargetAtTime(inside ? 0.24 : 0.72, now, 0.34);
    if (!walk.footstep) return;

    const { offset, gain } = surfaces[material];
    this.variant = (this.variant + 1 + Math.floor(Math.random() * 3)) % 4;
    this.foot *= -1;
    const strike = new AudioBufferSourceNode(this.context, {
      buffer: steps,
      playbackRate: 0.94 + Math.random() * 0.12,
    });
    const volume = new GainNode(this.context, {
      gain: gain * walk.footstep * (0.9 + Math.random() * 0.2),
    });
    const side = new StereoPannerNode(this.context, { pan: this.foot * 0.13 });
    strike.connect(volume).connect(side).connect(master);
    strike.start(now, offset + this.variant * 0.5, 0.5);
  }
}
