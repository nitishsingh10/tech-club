import { MutableRefObject, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveView, DOMAINS } from '../data/clubData';

export type StoryAct = 'gateway' | 'domains' | 'events';

interface CameraRigProps {
  targetScrollRef: MutableRefObject<number>;
  activeView: ActiveView;
  currentActRef: MutableRefObject<StoryAct>;
  onActChange: (act: StoryAct) => void;
  scrubberInputRef: MutableRefObject<HTMLInputElement | null>;
  scrubberPctRef: MutableRefObject<HTMLSpanElement | null>;
}

export function CameraRig({
  targetScrollRef,
  activeView,
  currentActRef,
  onActChange,
  scrubberInputRef,
  scrubberPctRef,
}: CameraRigProps) {
  const { camera, pointer } = useThree();
  const smoothedScroll = useRef(0);
  const smoothPos = useRef(new THREE.Vector3(0, 3.1, 27.5));
  const smoothLook = useRef(new THREE.Vector3(0, 2.5, 13.0));
  const dojoPhaseRef = useRef(0);

  const { posCurve, lookCurve } = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.1, 27.5),  // Act 0: Sanctuary Threshold Torii + PWIOI
      new THREE.Vector3(0, 2.9, 17.0),  // Gliding cleanly under the Crimson Torii
      new THREE.Vector3(0, 2.8, 5.0),   // Act 1: Entering the Domains Courtyard
      new THREE.Vector3(0, 3.0, -8.5),  // Between the 4 Domain Plinths
      new THREE.Vector3(0, 4.1, -22.5), // Approaching Sanctuary Plaza
      new THREE.Vector3(0, 3.7, -30.5), // Act 2: Centered between Coding Dojo (L) & Garuda (R)
    ]);

    const look = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.7, 13.0),
      new THREE.Vector3(0, 2.4, 2.0),
      new THREE.Vector3(0, 2.1, -9.0),
      new THREE.Vector3(0, 2.1, -22.0),
      new THREE.Vector3(0, 2.3, -43.0),
      new THREE.Vector3(0, 2.4, -45.0),
    ]);

    return { posCurve: pos, lookCurve: look };
  }, []);

  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Zero-React-rerender smooth scroll damping
    const nextScroll = THREE.MathUtils.lerp(
      smoothedScroll.current,
      targetScrollRef.current,
      1 - Math.exp(-8 * dt)
    );
    smoothedScroll.current = nextScroll;

    // Update scrubber UI directly via refs (0 React overhead)
    const pct = Math.round(nextScroll * 100);
    if (scrubberInputRef.current && document.activeElement !== scrubberInputRef.current) {
      scrubberInputRef.current.value = String(pct);
    }
    if (scrubberPctRef.current) {
      scrubberPctRef.current.textContent = `${pct}%`;
    }

    // Only notify React when crossing between major chapters
    const nextAct: StoryAct =
      nextScroll < 0.23 ? 'gateway' : nextScroll < 0.64 ? 'domains' : 'events';
    if (nextAct !== currentActRef.current) {
      currentActRef.current = nextAct;
      onActChange(nextAct);
    }

    if (activeView === 'coding-dojo') {
      // Smooth entry motion straight through the Torii & sliding Shoji doors inside the Dojo
      dojoPhaseRef.current = Math.min(1, dojoPhaseRef.current + dt * 0.78);
      const p = dojoPhaseRef.current;
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

      const entryStart = new THREE.Vector3(-10.4, 2.5, -33.2);
      const entryEnd = new THREE.Vector3(-12.2, 2.15, -42.2);
      tmpTargetPos.lerpVectors(entryStart, entryEnd, ease);

      const lookStart = new THREE.Vector3(-12.5, 2.2, -44.5);
      const lookEnd = new THREE.Vector3(-12.9, 1.95, -48.2);
      tmpTargetLook.lerpVectors(lookStart, lookEnd, ease);
    } else {
      dojoPhaseRef.current = Math.max(0, dojoPhaseRef.current - dt * 1.5);

      if (activeView === 'garuda') {
        // Heroic 3/4 framing of the perched 3D Eagle on the right half (clear of left dossier)
        tmpTargetPos.set(10.0, 5.0, -35.8);
        tmpTargetLook.set(11.1, 4.4, -43.8);
      } else if (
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
        }
      } else {
        const t = THREE.MathUtils.clamp(nextScroll, 0, 1);
        posCurve.getPointAt(t, tmpTargetPos);
        lookCurve.getPointAt(t, tmpTargetLook);
      }
    }

    const parallaxScale = activeView === 'journey' ? 0.45 : 0.18;
    tmpTargetPos.x += pointer.x * parallaxScale;
    tmpTargetPos.y += pointer.y * (parallaxScale * 0.4);

    const lerpRate = activeView === 'coding-dojo' ? 4.8 : 4.2;
    smoothPos.current.lerp(tmpTargetPos, 1 - Math.exp(-lerpRate * dt));
    smoothLook.current.lerp(tmpTargetLook, 1 - Math.exp(-lerpRate * dt));

    camera.position.copy(smoothPos.current);
    camera.lookAt(smoothLook.current);
  });

  return null;
}
