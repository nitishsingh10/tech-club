import { forestFloor } from '../three/forestFloor';
import { closestGuide, guardians } from '../three/guardians';
import { observatory, rewards } from '../three/observatory';
import type { Guide } from '../data/guides';
import { climbingRoutes } from '../three/traversal';
import { grotto } from '../three/grotto';
import { motes, undergrowth } from '../three/finishes';
import { relics, nearbyRelic } from '../three/relics';
import { equipped, nextQuest, activeQuest, order, type Action, type Journal } from '../data/mysteries';
import type { WorldAudio } from '../three/worldAudio';
import { waterfall } from '../three/waterfall';
import { willOfFire } from '../three/fire';
import { useEffect, useRef, useState, type RefObject } from 'react';
import * as T from 'three';
import { Site } from '../three/build';
import { gate, bridge } from '../three/gate';
import { garden, particles, banks } from '../three/garden';
import { courtyard } from '../three/monuments';
import { halls } from '../three/halls';
import { lighting, surface } from '../three/lighting';
import { film } from '../three/film';
import { paths } from '../three/paths';
import { Walk, type Visit, type Notify } from '../three/walk';

interface WorldProps {
  speaker: Guide | null;
  onTourEnd: () => void;
  onFrame: (walk: Walk, dt: number) => void;
  journal: Journal;
  onRelic: (id: Action | null) => void;
  interact: (id: Action) => void;
  audio: WorldAudio;
  request: Visit;
  paused: boolean;
  walker: RefObject<Walk | null>;
  onDomain: (index: number) => void;
  onProject: (text: string) => void;
  onExhibit: (id: number) => void;
  onInspect: (id: number) => void;
  onDesk: (id: number) => void;
  onEditor: (id: number) => void;
  onNearby: (index: number) => void;
  notify: Notify;
}

export function World({
  speaker,
  onTourEnd,
  onFrame,
  journal,
  onRelic,
  interact,
  audio,
  request,
  paused,
  notify,
  walker,
  onNearby,
  onDesk,
  onExhibit,
  onInspect,
  onEditor,
  onDomain,
  onProject,
}: WorldProps) {
  const mount = useRef<HTMLDivElement>(null);

  const adventure = useRef({ journal, interact, onTourEnd, onFrame, speaker });
  useEffect(() => {
    adventure.current = { journal, interact, onTourEnd, onFrame, speaker };
  }, [journal, interact, onTourEnd, onFrame, speaker]);
  const initial = useRef(request);
  const frozen = useRef(paused);

  const [failure, setFailure] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    frozen.current = paused;
    if (paused) walker.current?.reset();
  }, [paused]);
  useEffect(() => {
    if (failure) notify(request.to, false, 0, 'tour', request.focus);
    else if (request !== initial.current) walker.current?.navigate(request.to, request.focus);
    initial.current = request;
  }, [request, failure, notify]);
  useEffect(() => {
    const host = mount.current!;
    let dispose: (() => void) | undefined;
    function start() {
      const canvas = host.querySelector('canvas')!;
      let renderer: T.WebGLRenderer;
      try {
        renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
      } catch {
        setFailure(true);
        return;
      }
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      // The architecture is static. Pay for the moon shadow map once.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      const output = film(renderer);
      const site = new Site();
      const camera = new T.PerspectiveCamera(54, 1, 0.06, 245);
      const walk = new Walk(site, camera, initial.current.to, notify);
      walker.current = walk;
      walk.onTourEnd = () => adventure.current.onTourEnd();
      lighting(site);
      gate(site);
      bridge(site);
      halls(site);
      garden(site);
      particles(site);
      banks(site);
      courtyard(site);
      paths(site);
      willOfFire(site);
      waterfall(site);
      undergrowth(site);
      motes(site);
      grotto(site);
      const updateRopes = climbingRoutes(site);
      site.finish();
      forestFloor(site);
      const actors = guardians(site, walk);
      const moon = observatory(site, walk);
      const gifts = rewards(site, walk);
      const hiddenItems = relics(site, () => adventure.current.journal);
      const water = surface(site, output.hdr);
      site.finish();
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      function resize() {
        walk.width = host.clientWidth;
        walk.height = host.clientHeight;
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio, 1.6, Math.sqrt(1910000 / (walk.width * walk.height))),
        );
        renderer.setSize(walk.width, walk.height, false);
        output.resize();
      }
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      resize();
      const stick = host.querySelector<HTMLElement>('.stick')!;
      let drag = -1,
        dragged = 0,
        joy = -1,
        ox = 0,
        oy = 0,
        cx = 0,
        cy = 0;
      function activeRelic() {
        const id = nearbyRelic(walk, adventure.current.journal);
        return typeof id === 'number' && adventure.current.journal.thread === order.length ? null : id;
      }
      function keydown(e: KeyboardEvent) {
        if (
          frozen.current ||
          walk.atDesk ||
          e.metaKey ||
          e.ctrlKey ||
          e.altKey ||
          e.repeat ||
          document.querySelector('dialog[open], .events-menu')
        )
          return;
        if (e.code === 'PageDown' || e.code === 'PageUp') {
          e.preventDefault();
          walk.advance(e.code === 'PageDown' ? 1 : -1);
          return;
        }
        if (e.code === 'Space' && walk.exploring) {
          e.preventDefault();
          walk.jump();
          return;
        }
        if (!walk.canWalk) return;
        if (e.code === 'KeyR') {
          const relic = activeRelic();
          if (relic !== null && relic !== 'bell') return adventure.current.interact(relic);
          const exhibit = walk.exhibitAt();
          if (exhibit >= 0) return onInspect(exhibit);
          if (walk.stationAt() >= 0) {
            walk.sit();
            return;
          }
          walk.switchDemo();
          const id = walk.nearbyDomain();
          if (id >= 0) onDomain(id);
          return;
        }
        if (
          ![
            'KeyW',
            'KeyS',
            'KeyA',
            'KeyD',
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
            'ShiftLeft',
            'ShiftRight',
          ].includes(e.code)
        )
          return;
        e.preventDefault();
        if (!e.code.startsWith('Shift')) walk.control();
        walk.keys.add(e.code);
      }
      function keyup(e: KeyboardEvent) {
        walk.keys.delete(e.code);
      }
      // Combine trackpad momentum into one deliberate checkpoint change.
      let lastWheel = -Infinity,
        delta = 0,
        direction = 0;
      function wheel(e: WheelEvent) {
        if (
          frozen.current ||
          walk.atDesk ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.shiftKey ||
          (drag !== -1 && walk.mode === 'tour') ||
          joy !== -1 ||
          Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
          document.querySelector('dialog[open], .events-menu')
        )
          return;
        const now = performance.now();
        const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? host.clientHeight : 1);
        if (walk.mode === 'walk') {
          lastWheel = -Infinity;
          walk.walkWheel(dy);
          return;
        }
        if (now - lastWheel > 165 || (direction * dy < 0 && Math.abs(dy) > 6)) {
          delta = direction = 0;
        }
        lastWheel = now;
        if (direction) return;
        delta += dy;
        if (Math.abs(delta) < 8) return;
        direction = Math.sign(delta);
        walk.advance(direction);
      }
      function down(e: PointerEvent) {
        if (frozen.current || walk.atDesk || e.button !== 0) return;
        if (stick.contains(e.target as Node)) {
          joy = e.pointerId;
          const rect = stick.getBoundingClientRect();
          cx = rect.x + rect.width / 2;
          cy = rect.y + rect.height / 2;
          walk.control();
          move(e);
        } else {
          drag = e.pointerId;
          dragged = 0;
          ox = e.clientX;
          oy = e.clientY;
        }
        host.setPointerCapture(e.pointerId);
      }
      function move(e: PointerEvent) {
        if (frozen.current || walk.atDesk) return;
        if (e.pointerId === joy) {
          walk.stick
            .set(e.clientX - cx, e.clientY - cy)
            .multiplyScalar(1 / 33)
            .clampLength(0, 1);
          stick.style.setProperty('--dx', walk.stick.x * 30 + 'px');
          stick.style.setProperty('--dy', walk.stick.y * 30 + 'px');
        } else if (e.pointerId === drag) {
          dragged += Math.hypot(e.clientX - ox, e.clientY - oy);
          if (dragged > 5 && walk.canWalk) walk.look(e.clientX - ox, e.clientY - oy);
          ox = e.clientX;
          oy = e.clientY;
        }
      }
      function release(e?: PointerEvent) {
        if (!e || e.pointerId === joy) {
          joy = -1;
          walk.stick.set(0, 0);
          stick.removeAttribute('style');
        }
        if (!e || e.pointerId === drag) drag = -1;
      }
      function stop() {
        release();
        walk.reset();
      }
      const listeners = new AbortController();
      const opts = { signal: listeners.signal };
      window.addEventListener('keydown', keydown, opts);
      window.addEventListener('keyup', keyup, opts);
      window.addEventListener('wheel', wheel, { ...opts, passive: true });
      window.addEventListener('blur', stop, opts);
      host.addEventListener('pointerdown', down, opts);
      host.addEventListener('pointermove', move, opts);
      host.addEventListener(
        'pointerup',
        (e) => {
          if (frozen.current || walk.atDesk || drag !== e.pointerId || dragged > 5) return;
          const rect = host.getBoundingClientRect();
          const pointer = new T.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            1 - ((e.clientY - rect.top) / rect.height) * 2,
          );
          const target = closestGuide(walk, pointer);
          if (target) return adventure.current.interact(target);
          const exhibit = walk.exhibitAt(pointer);
          if (exhibit >= 0) return onInspect(exhibit);
          const station = walk.stationAt(pointer);
          if (station >= 0) {
            walk.sit(station);
            return;
          }
          const id = walk.pickDomain(pointer.x, pointer.y);
          if (id >= 0) onDomain(id);
        },
        opts,
      );
      host.addEventListener('lostpointercapture', release, opts);
      document.addEventListener('visibilitychange', stop, opts);
      let lastRelic: Action | null = null;
      let then = performance.now(),
        frame = 0,
        project = '',
        desk = -1,
        editor = -1,
        exhibit = -1,
        nearby = -1,
        hasFrame = false;
      function render(now: number) {
        frame = requestAnimationFrame(render);
        const dt = T.MathUtils.clamp((now - then) / 1000, 0, 0.08);
        then = now;
        const { journal, speaker } = adventure.current;
        if (frozen.current && hasFrame && !speaker) {
          return;
        }
        walk.secondWind = walk.exploring && equipped(journal, 4);
        walk.emberStride = walk.exploring && equipped(journal, 5);

        walk.reduced = motion.matches;
        if (!speaker) walk.tick(dt);
        else walk.footstep = 0;
        const stage = nextQuest(journal),
          active = activeQuest(journal);
        for (const { objects, task } of hiddenItems)
          objects.visible = walk.exploring && (task === active || (task < stage && task !== 5));
        actors(speaker, dt);
        updateRopes(walk, journal, dt);
        moon(journal, site.clock.value);
        gifts(journal, site.clock.value, dt);
        if (!speaker) adventure.current.onFrame(walk, dt);
        audio.update(camera, walk);
        const target = activeRelic();
        if (target !== lastRelic) {
          lastRelic = target;
          onRelic(target);
        }
        if (target === 'bell' && !adventure.current.journal.bell && walk.jumpHeight > 0.62)
          adventure.current.interact(target);
        const nextExhibit = walk.exhibitAt();
        if (nextExhibit !== exhibit) {
          exhibit = nextExhibit;
          onExhibit(exhibit);
        }
        const nextDesk = walk.stationAt();
        if (desk !== nextDesk) {
          desk = nextDesk;
          onDesk(desk);
        }
        if (editor !== walk.editorStation) {
          editor = walk.editorStation;
          onEditor(editor);
        }
        const hint = walk.projectorHint();
        if (hint !== project) {
          project = hint;
          onProject(hint);
        }
        const next = walk.nearbyDomain();
        if (next !== nearby) {
          nearby = next;
          onNearby(next);
        }
        if (!walk.reduced) site.clock.value += dt;
        site.updates.forEach((fn) => fn(site.clock.value));
        if (site.scene.userData.refreshShadows) {
          renderer.shadowMap.needsUpdate = true;
          site.scene.userData.refreshShadows = false;
        }
        output.render(site.scene, camera);
        if (!hasFrame) {
          setLoaded(true);
          hasFrame = true;
        }
      }
      render(performance.now());
      dispose = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        listeners.abort();
        walker.current = null;
        site.scene.userData.disposed = true;
        const materials = new Set<T.Material>();
        site.scene.traverse((o) => {
          if (
            o instanceof T.Mesh ||
            o instanceof T.Points ||
            o instanceof T.Line ||
            o instanceof T.Sprite
          ) {
            o.geometry.dispose();
            for (const mat of ([] as T.Material[]).concat(o.material)) materials.add(mat);
          }
        });
        materials.forEach((m) => {
          for (const value of Object.values(m)) if (value instanceof T.Texture) value.dispose();
          m.dispose();
        });
        site.textures.forEach((tex) => tex.dispose());
        output.dispose();
        water.dispose();
        site.scene.traverse((o) => {
          if (o instanceof T.DirectionalLight) o.shadow.dispose();
        });
        renderer.dispose();
      };
    }
    const startFrame = requestAnimationFrame(start);
    return () => {
      cancelAnimationFrame(startFrame);
      dispose?.();
    };
  }, [
    audio,
    notify,
    walker,
    onNearby,
    onRelic,
    onDomain,
    onProject,
    onDesk,
    onEditor,
    onExhibit,
    onInspect,
  ]);
  return (
    <div className="world" ref={mount}>
      <canvas aria-label="Walkable sanctuary" />
      <div className="shade" />
      <div className="stick" aria-label="Move">
        <i />
      </div>
      {!loaded && (
        <div className="loading">
          {failure ? '3D requires WebGL 2. Use the menu to browse the club.' : 'Entering sanctuary…'}
        </div>
      )}
    </div>
  );
}
