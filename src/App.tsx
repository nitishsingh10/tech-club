import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveView, DomainId, EventId } from './data/clubData';
import { SceneEnvironment } from './three/SceneEnvironment';
import { GatewayAndNexus } from './three/GatewayAndNexus';
import { CodingDojo } from './three/CodingDojo';
import { GarudaEagle } from './three/GarudaEagle';
import { CameraRig, NavMode, StoryAct } from './three/CameraRig';
import { HudOverlay } from './components/HudOverlay';

export type HoverTarget = 'gateway' | DomainId | EventId;

export function App() {
  const targetScrollRef = useRef(0);
  const navModeRef = useRef<NavMode>('spline');
  const isGateOpenRef = useRef(false);
  const currentActRef = useRef<StoryAct>('gateway');
  const scrubberInputRef = useRef<HTMLInputElement | null>(null);
  const scrubberPctRef = useRef<HTMLSpanElement | null>(null);
  const touchYRef = useRef<number | null>(null);
  const hoverClearTimerRef = useRef<number | null>(null);

  const [act, setAct] = useState<StoryAct>('gateway');
  const [gateOpened, setGateOpened] = useState(false);
  const [navMode, setNavMode] = useState<NavMode>('spline');
  const [activeView, setActiveView] = useState<ActiveView>('journey');
  const [hoveredTarget, setHoveredTarget] = useState<HoverTarget | null>(null);

  const handleHoverTarget = useCallback((target: HoverTarget | null) => {
    if (hoverClearTimerRef.current !== null) {
      window.clearTimeout(hoverClearTimerRef.current);
      hoverClearTimerRef.current = null;
    }

    if (target) {
      setHoveredTarget(target);
    } else {
      hoverClearTimerRef.current = window.setTimeout(() => {
        setHoveredTarget(null);
      }, 120);
    }
  }, []);

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('.custom-scroll')) return;

      e.preventDefault();
      navModeRef.current = 'spline';
      setNavMode('spline');
      setActiveView((prev) => (prev !== 'journey' ? 'journey' : prev));
      targetScrollRef.current = THREE.MathUtils.clamp(
        targetScrollRef.current + e.deltaY * 0.0008,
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

      navModeRef.current = 'spline';
      setNavMode('spline');
      setActiveView((prev) => (prev !== 'journey' ? 'journey' : prev));
      targetScrollRef.current = THREE.MathUtils.clamp(
        targetScrollRef.current + dy * 0.0024,
        0,
        1
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveView('journey');
        if (document.pointerLockElement) {
          document.exitPointerLock();
        }
      }
      if (
        ['w', 'a', 's', 'd', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase()) &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
      ) {
        setActiveView((prev) => (prev !== 'journey' ? 'journey' : prev));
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
      if (hoverClearTimerRef.current !== null) {
        window.clearTimeout(hoverClearTimerRef.current);
      }
    };
  }, []);

  const handleJumpToScroll = (p: number) => {
    navModeRef.current = 'spline';
    setNavMode('spline');
    targetScrollRef.current = THREE.MathUtils.clamp(p, 0, 1);
  };

  const handleSelectView = (view: ActiveView) => {
    setActiveView(view);
    if (view === 'coding-dojo' || view === 'garuda') {
      isGateOpenRef.current = true;
      navModeRef.current = 'spline';
      setNavMode('spline');
      targetScrollRef.current = 0.95;
    } else if (
      view === 'web-dev' ||
      view === 'cp' ||
      view === 'aiml' ||
      view === 'open-source'
    ) {
      isGateOpenRef.current = true;
      navModeRef.current = 'spline';
      setNavMode('spline');
      targetScrollRef.current = 0.44;
    }
  };

  const handleToggleWalkMode = () => {
    if (navModeRef.current === 'free') {
      navModeRef.current = 'spline';
      setNavMode('spline');
      if (document.pointerLockElement) document.exitPointerLock();
    } else {
      setActiveView('journey');
      navModeRef.current = 'free';
      setNavMode('free');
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
    <div className="relative h-screen w-screen overflow-hidden bg-[#141c33]">
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ fov: 52, near: 0.1, far: 200, position: [0, 3.1, 27.5] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.56,
        }}
        onPointerMissed={() => {
          setHoveredTarget(null);
          if (activeView !== 'journey') setActiveView('journey');
        }}
      >
        <Suspense fallback={null}>
          <SceneEnvironment />
          <CameraRig
            targetScrollRef={targetScrollRef}
            navModeRef={navModeRef}
            isGateOpenRef={isGateOpenRef}
            activeView={activeView}
            currentActRef={currentActRef}
            onActChange={setAct}
            onGateOpenChange={setGateOpened}
            onNavModeChange={setNavMode}
            scrubberInputRef={scrubberInputRef}
            scrubberPctRef={scrubberPctRef}
          />

          <GatewayAndNexus
            selectedDomain={selectedDomain}
            isGateOpenRef={isGateOpenRef}
            onSelectDomain={(id) => handleSelectView(id)}
            onHoverTarget={handleHoverTarget}
            onEnterFromGateway={() => {
              isGateOpenRef.current = true;
              setGateOpened(true);
              handleJumpToScroll(0.42);
            }}
          />

          <CodingDojo
            isEntered={activeView === 'coding-dojo'}
            onEnter={() => handleSelectView('coding-dojo')}
            onHoverChange={(h) => handleHoverTarget(h ? 'coding-dojo' : null)}
          />

          <GarudaEagle
            isFocused={activeView === 'garuda'}
            onSelect={() => handleSelectView('garuda')}
            onHoverChange={(h) => handleHoverTarget(h ? 'garuda' : null)}
          />
        </Suspense>
      </Canvas>

      <HudOverlay
        act={act}
        gateOpened={gateOpened}
        navMode={navMode}
        activeView={activeView}
        hoveredTarget={hoveredTarget}
        scrubberInputRef={scrubberInputRef}
        scrubberPctRef={scrubberPctRef}
        onJumpToScroll={handleJumpToScroll}
        onSelectView={handleSelectView}
        onToggleWalkMode={handleToggleWalkMode}
      />
    </div>
  );
}

export default App;
