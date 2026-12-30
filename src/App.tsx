import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveView } from './data/clubData';
import { SceneEnvironment } from './three/SceneEnvironment';
import { GatewayAndNexus } from './three/GatewayAndNexus';
import { CodingDojo } from './three/CodingDojo';
import { GarudaEagle } from './three/GarudaEagle';
import { CameraRig } from './three/CameraRig';
import { HudOverlay } from './components/HudOverlay';

export function App() {
  const targetScrollRef = useRef(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeView, setActiveView] = useState<ActiveView>('journey');
  const touchYRef = useRef<number | null>(null);

  // Smoothly damp targetScrollRef -> React scrollProgress so wheel/trackpad zooms silkily
  useEffect(() => {
    let rafId = 0;
    let current = 0;

    const tick = () => {
      const target = targetScrollRef.current;
      const next = current + (target - current) * 0.1;
      if (Math.abs(next - current) > 0.0002) {
        current = next;
        setScrollProgress(current);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Capture wheel, touch, and keyboard input to drive Z-depth zoom instead of page scroll
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      // Allow scrolling inside modal or dossier overlays if cursor is over them
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('.custom-scroll')) return;

      e.preventDefault();
      if (activeView !== 'journey') {
        setActiveView('journey');
      }
      const delta = e.deltaY * 0.00075;
      targetScrollRef.current = THREE.MathUtils.clamp(
        targetScrollRef.current + delta,
        0,
        1
      );
    };

    const onTouchStart = (e: TouchEvent) => {
      touchYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('.custom-scroll')) return;
      if (touchYRef.current === null) return;

      const currentY = e.touches[0]?.clientY ?? touchYRef.current;
      const dy = touchYRef.current - currentY;
      touchYRef.current = currentY;

      if (activeView !== 'journey') {
        setActiveView('journey');
      }
      targetScrollRef.current = THREE.MathUtils.clamp(
        targetScrollRef.current + dy * 0.0022,
        0,
        1
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveView('journey');
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        setActiveView('journey');
        targetScrollRef.current = THREE.MathUtils.clamp(
          targetScrollRef.current + 0.14,
          0,
          1
        );
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        setActiveView('journey');
        targetScrollRef.current = THREE.MathUtils.clamp(
          targetScrollRef.current - 0.14,
          0,
          1
        );
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeView]);

  const handleJumpToScroll = (p: number) => {
    targetScrollRef.current = THREE.MathUtils.clamp(p, 0, 1);
  };

  const handleSelectView = (view: ActiveView) => {
    setActiveView(view);
    if (view === 'coding-dojo' || view === 'garuda') {
      targetScrollRef.current = 0.95;
    } else if (
      view === 'web-dev' ||
      view === 'cp' ||
      view === 'aiml' ||
      view === 'open-source'
    ) {
      targetScrollRef.current = 0.44;
    }
  };

  const selectedDomain =
    activeView === 'web-dev' ||
    activeView === 'cp' ||
    activeView === 'aiml' ||
    activeView === 'open-source'
      ? activeView
      : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040711]">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{ fov: 46, near: 0.1, far: 160, position: [0, 3.4, 29] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
        onPointerMissed={() => {
          if (activeView !== 'journey') setActiveView('journey');
        }}
      >
        <Suspense fallback={null}>
          <SceneEnvironment />
          <CameraRig scrollProgress={scrollProgress} activeView={activeView} />

          <GatewayAndNexus
            selectedDomain={selectedDomain}
            onSelectDomain={(id) => handleSelectView(id)}
          />

          <CodingDojo
            isEntered={activeView === 'coding-dojo'}
            onEnter={() => handleSelectView('coding-dojo')}
          />

          <GarudaEagle
            isFocused={activeView === 'garuda'}
            onSelect={() => handleSelectView('garuda')}
          />
        </Suspense>
      </Canvas>

      <HudOverlay
        scrollProgress={scrollProgress}
        activeView={activeView}
        onJumpToScroll={handleJumpToScroll}
        onSelectView={handleSelectView}
      />
    </div>
  );
}

export default App;
