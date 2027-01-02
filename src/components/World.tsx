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
import { Walk } from '../three/walk';

interface WorldProps {
  request: { to: number; free?: boolean };
  paused: boolean;
  walker: RefObject<Walk | null>;
  beacon: RefObject<HTMLButtonElement | null>;
  onDomain: (index: number) => void;
  onProject: (text: string) => void;
  onExhibit: (id: number) => void;
  onInspect: (id: number) => void;
  onDesk: (id: number) => void;
  onEditor: (id: number) => void;
  onNearby: (index: number) => void;
  onScrollNavigate: (direction: number) => void;
  notify: (index: number, free: boolean, floor?: number) => void;
}

export function World({
  request,
  paused,
  beacon,
  notify,
  walker,
  onNearby,
  onScrollNavigate,
  onDesk,
  onExhibit,
  onInspect,
  onEditor,
  onDomain,
  onProject,
}: WorldProps) {
  const mount = useRef<HTMLDivElement>(null);

  const initial = useRef(request);
  const frozen = useRef(paused);

  const [failure, setFailure] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    frozen.current = paused;
    if (paused) walker.current?.reset();
  }, [paused]);
  useEffect(() => {
    if (failure) notify(request.to, false);
    else if (request !== initial.current) walker.current?.navigate(request.to, request.free);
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
      const walk = new Walk(site, camera, initial.current.to, notify, beacon.current!);
      walker.current = walk;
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
        cy = 0,
        wheelTotal = 0,
        wheelTimer: number | undefined;
      function keydown(e: KeyboardEvent) {
        if (frozen.current || walk.atDesk || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.code === 'KeyR' && !e.repeat) {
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
      function wheel(e: WheelEvent) {
        if (frozen.current || walk.atDesk || e.ctrlKey || e.metaKey) return;
        // A horizontal two-finger trackpad gesture turns the camera.
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 0.5) {
          walk.look(e.deltaX, 0);
          return;
        }
        if (e.deltaY === 0) return;
        const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
        wheelTotal += e.deltaY * scale;
        if (wheelTimer !== undefined) window.clearTimeout(wheelTimer);
        wheelTimer = window.setTimeout(() => {
          const delta = wheelTotal;
          wheelTotal = 0;
          wheelTimer = undefined;
          if (Math.abs(delta) < 16 || frozen.current || walk.atDesk) return;
          walk.reset();
          onScrollNavigate(Math.sign(delta));
        }, 160);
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
          walk.look(e.clientX - ox, e.clientY - oy);
          ox = e.clientX;
          oy = e.clientY;
        } else if (e.pointerType === 'mouse') {
          const rect = host.getBoundingClientRect();
          const inside =
            e.clientX >= rect.left && e.clientX <= rect.right &&
            e.clientY >= rect.top && e.clientY <= rect.bottom;
          if (!inside) {
            walk.clearPointerLook();
            return;
          }
          const x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
          const y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
          walk.lookAtPointer(x, y);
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
      // Listen at window capture level so overlays/child elements cannot swallow
      // cursor movement. The handler itself limits look control to the world rect.
      window.addEventListener('pointermove', move, { ...opts, capture: true });
      // Mousemove is the primary absolute-position look input. Keep it global
      // so UI overlays and trackpads cannot interrupt camera steering.
      window.addEventListener(
        'mousemove',
        (e) => {
          if (frozen.current || walk.atDesk) return;
          const rect = host.getBoundingClientRect();
          const inside =
            e.clientX >= rect.left && e.clientX <= rect.right &&
            e.clientY >= rect.top && e.clientY <= rect.bottom;
          if (!inside) {
            walk.clearPointerLook();
            return;
          }
          const x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
          const y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
          walk.lookAtPointer(x, y);
        },
        { ...opts, capture: true },
      );
      host.addEventListener(
        'pointerup',
        (e) => {
          if (frozen.current || walk.atDesk || drag !== e.pointerId || dragged > 5) return;
          const rect = host.getBoundingClientRect();
          const pointer = new T.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            1 - ((e.clientY - rect.top) / rect.height) * 2,
          );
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
        if (frozen.current && hasFrame) return;

        walk.reduced = motion.matches;
        walk.tick(dt);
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
        if (wheelTimer !== undefined) window.clearTimeout(wheelTimer);
        wheelTotal = 0;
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
  }, [beacon, notify, walker, onNearby, onDomain, onProject, onDesk, onEditor, onExhibit, onInspect, onScrollNavigate]);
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
