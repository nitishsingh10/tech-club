import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveView, DOMAINS } from '../data/clubData';

interface CameraRigProps {
  scrollProgress: number;
  activeView: ActiveView;
}

export function CameraRig({ scrollProgress, activeView }: CameraRigProps) {
  const { camera, pointer } = useThree();
  const smoothPos = useRef(new THREE.Vector3(0, 3.4, 29));
  const smoothLook = useRef(new THREE.Vector3(0, 2.8, 12));
  const dojoPhaseRef = useRef(0);

  // Smooth Z-axis fly-through spline: Gateway -> Nexus/Domains -> Events Plaza
  const { posCurve, lookCurve } = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.4, 29.0),  // Act 0: Facing monumental PWIOI Gateway
      new THREE.Vector3(0, 3.0, 17.5),  // Passing right through the Gateway rings
      new THREE.Vector3(0, 2.9, 5.5),   // Act 1: Entering PWIOI Nexus Hall
      new THREE.Vector3(0, 3.2, -8.5),  // Gliding between the 4 Domain Monoliths
      new THREE.Vector3(0, 4.4, -22.5), // Rising into the Events Sanctuary overview
      new THREE.Vector3(0, 3.9, -31.5), // Act 2: Centered between Coding Dojo (L) & Garuda (R)
    ]);

    const look = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.2, 13.0),
      new THREE.Vector3(0, 2.7, 2.0),
      new THREE.Vector3(0, 2.3, -9.0),
      new THREE.Vector3(0, 2.2, -23.0),
      new THREE.Vector3(0, 2.4, -44.0),
      new THREE.Vector3(0, 2.5, -46.0),
    ]);

    return { posCurve: pos, lookCurve: look };
  }, []);

  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (activeView === 'coding-dojo') {
      // Two-stage "stepping into the Dojo" motion: align at Torii -> glide inside past sliding shoji doors!
      dojoPhaseRef.current = Math.min(1, dojoPhaseRef.current + dt * 0.72);
      const p = dojoPhaseRef.current;
      // Smooth ease-in-out curve
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

      const entryStart = new THREE.Vector3(-10.8, 2.6, -34.0);
      const entryEnd = new THREE.Vector3(-12.75, 2.15, -43.2);
      tmpTargetPos.lerpVectors(entryStart, entryEnd, ease);

      const lookStart = new THREE.Vector3(-13.0, 2.2, -45.5);
      const lookEnd = new THREE.Vector3(-13.25, 1.95, -49.2);
      tmpTargetLook.lerpVectors(lookStart, lookEnd, ease);
    } else {
      dojoPhaseRef.current = Math.max(0, dojoPhaseRef.current - dt * 1.4);

      if (activeView === 'garuda') {
        // Dramatic 3/4 heroic sweep framing the perched 3D Eagle on the right half (clear of left dossier)
        tmpTargetPos.set(10.4, 5.05, -36.8);
        tmpTargetLook.set(11.5, 4.45, -44.8);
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
          tmpTargetPos.set(dx + sign * 3.8, 2.65, dz + 5.2);
          tmpTargetLook.set(dx, 2.15, dz);
        }
      } else {
        // Scroll-driven flight along the main spline
        const t = THREE.MathUtils.clamp(scrollProgress, 0, 1);
        posCurve.getPointAt(t, tmpTargetPos);
        lookCurve.getPointAt(t, tmpTargetLook);
      }
    }

    // Subtle responsive cursor parallax so the 3D scene feels tactile
    const parallaxScale = activeView === 'journey' ? 0.55 : 0.22;
    tmpTargetPos.x += pointer.x * parallaxScale;
    tmpTargetPos.y += pointer.y * (parallaxScale * 0.45);

    const lerpRate = activeView === 'coding-dojo' ? 4.2 : 3.6;
    smoothPos.current.lerp(tmpTargetPos, 1 - Math.exp(-lerpRate * dt));
    smoothLook.current.lerp(tmpTargetLook, 1 - Math.exp(-lerpRate * dt));

    camera.position.copy(smoothPos.current);
    camera.lookAt(smoothLook.current);
  });

  return null;
}
