import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveView, DOMAINS } from '../data/clubData';
import { getBridgeDeckHeight } from './WorldScenery';

export type StoryAct = 'gateway' | 'domains' | 'events';
export type NavMode = 'spline' | 'free';

interface CameraRigProps {
  targetScrollRef: MutableRefObject<number>;
  navModeRef: MutableRefObject<NavMode>;
  isGateOpenRef: MutableRefObject<boolean>;
  activeView: ActiveView;
  currentActRef: MutableRefObject<StoryAct>;
  onActChange: (act: StoryAct) => void;
  onGateOpenChange: (open: boolean) => void;
  onNavModeChange: (mode: NavMode) => void;
  scrubberInputRef: MutableRefObject<HTMLInputElement | null>;
  scrubberPctRef: MutableRefObject<HTMLSpanElement | null>;
}

/**
 * Clamps player position inside the playable courtyard, bridge, and Events Plaza.
 */
function clampWalkPosition(pos: THREE.Vector3) {
  pos.z = THREE.MathUtils.clamp(pos.z, -55.0, 29.0);

  if (pos.z < -17.3 && pos.z > -28.7) {
    // On the arched bridge over the flowing river: keep safely inside handrails
    pos.x = THREE.MathUtils.clamp(pos.x, -1.75, 1.75);
  } else if (pos.z >= -17.3) {
    // North Threshold & Domains Courtyard
    pos.x = THREE.MathUtils.clamp(pos.x, -8.6, 8.6);
  } else {
    // South Events Sanctuary Plaza
    pos.x = THREE.MathUtils.clamp(pos.x, -19.2, 19.2);
  }
}

/**
 * Computes realistic standing eye-height across courtyard, arched bridge, and Dojo veranda.
 */
function getGroundEyeHeight(x: number, z: number): number {
  if (z < -17.3 && z > -28.7) {
    return getBridgeDeckHeight(z) + 1.95;
  }
  // Inside Coding Dojo platform bounds
  if (x > -18 && x < -7 && z > -49.5 && z < -38.5) {
    return 0.67 + 1.85;
  }
  return 2.05;
}

export function CameraRig({
  targetScrollRef,
  navModeRef,
  isGateOpenRef,
  activeView,
  currentActRef,
  onActChange,
  onGateOpenChange,
  onNavModeChange,
  scrubberInputRef,
  scrubberPctRef,
}: CameraRigProps) {
  const { camera, pointer, gl } = useThree();
  const smoothedScroll = useRef(0);
  const smoothPos = useRef(new THREE.Vector3(0, 3.1, 27.5));
  const smoothLook = useRef(new THREE.Vector3(0, 3.8, 12.0));
  const dojoPhaseRef = useRef(0);

  // Free-walk game state
  const keysRef = useRef<Record<string, boolean>>({});
  const freePosRef = useRef(new THREE.Vector3(0, 2.05, 27.5));
  const yawRef = useRef(0);
  const pitchRef = useRef(0.05);
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  const { posCurve, lookCurve } = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.1, 27.5),  // Act 0: Facing Sanctuary Torii, Full Moon & Comet sky
      new THREE.Vector3(0, 2.9, 17.0),  // Passing under Torii
      new THREE.Vector3(0, 2.8, 5.0),   // Act 1: Domains Courtyard
      new THREE.Vector3(0, 2.8, -8.5),  // Between 4 Domain Plinths
      new THREE.Vector3(0, 3.3, -23.0), // Cresting the Arched Taikobashi Bridge over flowing river
      new THREE.Vector3(0, 3.6, -32.0), // Act 2: Events Sanctuary Plaza (Dojo L, Garuda R)
    ]);

    const look = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.0, 12.0),
      new THREE.Vector3(0, 3.2, 2.0),
      new THREE.Vector3(0, 2.5, -9.0),
      new THREE.Vector3(0, 2.4, -22.5),
      new THREE.Vector3(0, 2.6, -42.0),
      new THREE.Vector3(0, 2.7, -45.0),
    ]);

    return { posCurve: pos, lookCurve: look };
  }, []);

  // Wire WASD / Arrow movement & Mouse Drag / PointerLock 360° look
  useEffect(() => {
    const dom = gl.domElement;

    const syncFreeWalkFromCamera = () => {
      freePosRef.current.copy(camera.position);
      clampWalkPosition(freePosRef.current);
      const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      yawRef.current = euler.y;
      pitchRef.current = THREE.MathUtils.clamp(euler.x, -1.1, 1.25);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        keysRef.current[k] = true;
        if (['w', 'a', 's', 'd', 'arrowleft', 'arrowright'].includes(k) && navModeRef.current !== 'free') {
          syncFreeWalkFromCamera();
          navModeRef.current = 'free';
          onNavModeChange('free');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      isDraggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDraggingRef.current = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      const locked = document.pointerLockElement === dom;
      if (!locked && !isDraggingRef.current) return;

      const dx = locked ? e.movementX : e.clientX - lastMouseRef.current.x;
      const dy = locked ? e.movementY : e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      if (!locked && Math.hypot(dx, dy) > 1 && navModeRef.current !== 'free') {
        syncFreeWalkFromCamera();
        navModeRef.current = 'free';
        onNavModeChange('free');
      }

      const sensitivity = locked ? 0.0022 : 0.0032;
      yawRef.current -= dx * sensitivity;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - dy * sensitivity,
        -1.05,
        1.2
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [camera, gl, navModeRef, onNavModeChange]);

  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetLook = useMemo(() => new THREE.Vector3(), []);
  const tmpForward = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // 1. If user is focused on Coding Dojo, Garuda, or a Domain, sweep smoothly there
    if (activeView === 'coding-dojo') {
      dojoPhaseRef.current = Math.min(1, dojoPhaseRef.current + dt * 0.78);
      const p = dojoPhaseRef.current;
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

      tmpTargetPos.lerpVectors(
        new THREE.Vector3(-10.4, 2.5, -33.2),
        new THREE.Vector3(-12.2, 2.15, -42.2),
        ease
      );
      tmpTargetLook.lerpVectors(
        new THREE.Vector3(-12.5, 2.2, -44.5),
        new THREE.Vector3(-12.9, 1.95, -48.2),
        ease
      );

      smoothPos.current.lerp(tmpTargetPos, 1 - Math.exp(-5.0 * dt));
      smoothLook.current.lerp(tmpTargetLook, 1 - Math.exp(-5.0 * dt));
      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);
      return;
    }

    dojoPhaseRef.current = Math.max(0, dojoPhaseRef.current - dt * 1.5);

    if (activeView === 'garuda') {
      tmpTargetPos.set(10.0, 5.0, -35.8);
      tmpTargetLook.set(11.1, 4.4, -43.8);
      smoothPos.current.lerp(tmpTargetPos, 1 - Math.exp(-4.5 * dt));
      smoothLook.current.lerp(tmpTargetLook, 1 - Math.exp(-4.5 * dt));
      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);
      return;
    }

    if (
      activeView === 'web-dev' ||
      activeView === 'cp' ||
      activeView === 'aiml' ||
      activeView === 'open-source'
    ) {
      const domain = DOMAINS.find((d) => d.id === activeView);
      if (domain) {
        const [dx, , dz] = domain.position;
        const sign = dx < 0 ? 1 : -1;
        tmpTargetPos.set(dx + sign * 3.4, 2.5, dz + 4.8);
        tmpTargetLook.set(dx, 2.0, dz);
        smoothPos.current.lerp(tmpTargetPos, 1 - Math.exp(-4.5 * dt));
        smoothLook.current.lerp(tmpTargetLook, 1 - Math.exp(-4.5 * dt));
        camera.position.copy(smoothPos.current);
        camera.lookAt(smoothLook.current);
        return;
      }
    }

    // 2. Game-style Free-Walk Navigation (WASD + Mouse Look / Drag + Bridge Height)
    if (navModeRef.current === 'free') {
      const keys = keysRef.current;
      const moveZ =
        (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
      const moveX =
        (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
      const speed = keys['shift'] ? 12.5 : 7.0;

      if (moveZ !== 0 || moveX !== 0) {
        tmpForward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current)).normalize();
        tmpRight.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current)).normalize();

        const moveVec = new THREE.Vector3()
          .addScaledVector(tmpForward, moveZ)
          .addScaledVector(tmpRight, moveX)
          .normalize()
          .multiplyScalar(speed * dt);

        freePosRef.current.add(moveVec);
        clampWalkPosition(freePosRef.current);
      }

      const targetEyeY = getGroundEyeHeight(freePosRef.current.x, freePosRef.current.z);
      freePosRef.current.y = THREE.MathUtils.lerp(
        freePosRef.current.y,
        targetEyeY,
        1 - Math.exp(-10 * dt)
      );

      // Open the PWIOI Tech Club gate when approaching/passing z < 24.0
      const shouldOpen = freePosRef.current.z < 24.0;
      if (shouldOpen !== isGateOpenRef.current) {
        isGateOpenRef.current = shouldOpen;
        onGateOpenChange(shouldOpen);
      }

      camera.position.lerp(freePosRef.current, 1 - Math.exp(-12 * dt));
      const lookQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(pitchRef.current, yawRef.current, 0, 'YXZ')
      );
      camera.quaternion.slerp(lookQuat, 1 - Math.exp(-14 * dt));

      // Sync scrubber & act cleanly to Z position while walking
      const approxScroll = THREE.MathUtils.clamp((27.5 - freePosRef.current.z) / 59.5, 0, 1);
      targetScrollRef.current = approxScroll;
      smoothedScroll.current = approxScroll;
      const pct = Math.round(approxScroll * 100);
      if (scrubberInputRef.current && document.activeElement !== scrubberInputRef.current) {
        scrubberInputRef.current.value = String(pct);
      }
      if (scrubberPctRef.current) {
        scrubberPctRef.current.textContent = `${pct}%`;
      }
      const nextAct: StoryAct =
        approxScroll < 0.23 ? 'gateway' : approxScroll < 0.64 ? 'domains' : 'events';
      if (nextAct !== currentActRef.current) {
        currentActRef.current = nextAct;
        onActChange(nextAct);
      }
      return;
    }

    // 3. Guided Scroll-to-Zoom Spline Flight
    const nextScroll = THREE.MathUtils.lerp(
      smoothedScroll.current,
      targetScrollRef.current,
      1 - Math.exp(-8 * dt)
    );
    smoothedScroll.current = nextScroll;

    const pct = Math.round(nextScroll * 100);
    if (scrubberInputRef.current && document.activeElement !== scrubberInputRef.current) {
      scrubberInputRef.current.value = String(pct);
    }
    if (scrubberPctRef.current) {
      scrubberPctRef.current.textContent = `${pct}%`;
    }

    const nextAct: StoryAct =
      nextScroll < 0.23 ? 'gateway' : nextScroll < 0.64 ? 'domains' : 'events';
    if (nextAct !== currentActRef.current) {
      currentActRef.current = nextAct;
      onActChange(nextAct);
    }

    const t = THREE.MathUtils.clamp(nextScroll, 0, 1);
    const shouldOpen = t > 0.04;
    if (shouldOpen !== isGateOpenRef.current) {
      isGateOpenRef.current = shouldOpen;
      onGateOpenChange(shouldOpen);
    }
    posCurve.getPointAt(t, tmpTargetPos);
    lookCurve.getPointAt(t, tmpTargetLook);

    tmpTargetPos.x += pointer.x * 0.4;
    tmpTargetPos.y += pointer.y * 0.16;

    smoothPos.current.lerp(tmpTargetPos, 1 - Math.exp(-4.5 * dt));
    smoothLook.current.lerp(tmpTargetLook, 1 - Math.exp(-4.5 * dt));
    camera.position.copy(smoothPos.current);
    camera.lookAt(smoothLook.current);
  });

  return null;
}
