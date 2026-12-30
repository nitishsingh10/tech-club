import { MutableRefObject, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Cpu,
  Feather,
  Gamepad2,
  GitBranch,
  Layers,
  Swords,
  Terminal,
  X,
} from 'lucide-react';
import type { HoverTarget } from '../App';
import {
  ActiveView,
  CLUB_INFO,
  DOMAINS,
  DomainId,
  EVENTS,
  EventId,
} from '../data/clubData';
import { NavMode, StoryAct } from '../three/CameraRig';
import { SpotlightCard } from './ReactBitsUI';

interface HudOverlayProps {
  act: StoryAct;
  gateOpened: boolean;
  navMode: NavMode;
  activeView: ActiveView;
  hoveredTarget: HoverTarget | null;
  scrubberInputRef: MutableRefObject<HTMLInputElement | null>;
  scrubberPctRef: MutableRefObject<HTMLSpanElement | null>;
  onJumpToScroll: (progress: number) => void;
  onSelectView: (view: ActiveView) => void;
  onToggleWalkMode: () => void;
}

const DOMAIN_ICONS: Record<DomainId, React.ReactNode> = {
  'web-dev': <Layers className="w-4 h-4 text-[#FDE68A]" />,
  cp: <Terminal className="w-4 h-4 text-[#E11D48]" />,
  aiml: <Cpu className="w-4 h-4 text-[#F5B971]" />,
  'open-source': <GitBranch className="w-4 h-4 text-[#F4F4F0]" />,
};

export function HudOverlay({
  act,
  gateOpened,
  navMode,
  activeView,
  hoveredTarget,
  scrubberInputRef,
  scrubberPctRef,
  onJumpToScroll,
  onSelectView,
  onToggleWalkMode,
}: HudOverlayProps) {
  const [modalTitle, setModalTitle] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const activeDomain = DOMAINS.find((d) => d.id === activeView) || null;
  const activeEvent =
    activeView === 'coding-dojo' || activeView === 'garuda'
      ? EVENTS[activeView]
      : null;

  const hoveredDomain =
    activeView === 'journey'
      ? DOMAINS.find((d) => d.id === hoveredTarget) || null
      : null;
  const hoveredEvent =
    activeView === 'journey' &&
    (hoveredTarget === 'coding-dojo' || hoveredTarget === 'garuda')
      ? EVENTS[hoveredTarget]
      : null;
  const hoveredGateway = activeView === 'journey' && hoveredTarget === 'gateway';

  const openRegistration = (title: string) => {
    setSubmitted(false);
    setModalTitle(title);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* ==================== PERSISTENT MINIMAL NAVBAR ==================== */}
      <header className="pointer-events-auto mx-auto flex w-full max-w-7xl items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#06070B]/70 px-4 py-2.5 backdrop-blur-xl">
        <button
          onClick={() => {
            onSelectView('journey');
            onJumpToScroll(0);
          }}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/[0.04] border border-white/10">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 6.5h18M6.5 6.5v12M17.5 6.5v12M3 10.5h18"
                stroke="#E11D48"
                strokeWidth="2"
                strokeLinecap="square"
              />
              <circle cx="12" cy="14.5" r="1.6" fill="#FDE68A" />
            </svg>
          </span>
          <div>
            <div className="font-display text-sm font-bold tracking-wider text-[#F4F4F0]">
              PW IOI
            </div>
            <div className="font-mono-code text-[10px] tracking-[0.18em] text-[#F4F4F0]/55">
              TECH CLUB · INNOVATION
            </div>
          </div>
        </button>

        <nav className="hidden md:flex items-center gap-1 font-mono-code text-[11px] tracking-[0.16em]">
          {[
            {
              label: '00 THRESHOLD',
              active: activeView === 'journey' && act === 'gateway',
              onClick: () => {
                onSelectView('journey');
                onJumpToScroll(0);
              },
            },
            {
              label: '01 DOMAINS',
              active:
                (activeView === 'journey' && act === 'domains') || Boolean(activeDomain),
              onClick: () => {
                onSelectView('journey');
                onJumpToScroll(0.42);
              },
            },
            {
              label: '02 EVENTS',
              active: activeView === 'journey' && act === 'events',
              onClick: () => {
                onSelectView('journey');
                onJumpToScroll(0.95);
              },
            },
            {
              label: 'CODING DOJO',
              active: activeView === 'coding-dojo',
              onClick: () => onSelectView('coding-dojo'),
            },
            {
              label: 'GARUDA',
              active: activeView === 'garuda',
              onClick: () => onSelectView('garuda'),
            },
          ].map((nav) => (
            <button
              key={nav.label}
              onClick={nav.onClick}
              className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                nav.active
                  ? 'bg-[#E11D48]/18 text-[#F4F4F0] border border-[#E11D48]/50'
                  : 'text-[#F4F4F0]/65 hover:text-[#F4F4F0] hover:bg-white/5 border border-transparent'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleWalkMode}
            title="Walk around using WASD / Arrow Keys + Drag to Look"
            className={`hidden sm:inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono-code text-[10px] tracking-[0.14em] transition cursor-pointer ${
              navMode === 'free'
                ? 'border-[#FDE68A] bg-[#FDE68A]/15 text-[#FDE68A]'
                : 'border-white/15 bg-white/5 text-[#F4F4F0]/80 hover:border-[#FDE68A]/60'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            {navMode === 'free' ? 'WALK MODE: ON' : 'FREE WALK (WASD)'}
          </button>

          <button
            onClick={() => openRegistration('Join PWIOI Tech Club')}
            className="rounded border border-[#E11D48] bg-[#E11D48] px-3.5 py-1.5 font-mono-code text-[11px] font-semibold tracking-[0.18em] text-white hover:bg-[#F04E5E] transition cursor-pointer"
          >
            JOIN
          </button>
        </div>
      </header>

      {/* ==================== HOVER-TRIGGERED & FOCUSED MODALS ONLY ==================== */}
      <main className="relative mx-auto flex w-full max-w-7xl flex-1 items-center justify-between py-4">
        {/* 0. WELCOME + MOVEMENT PROMPT AT CLOSED SANCTUARY GATE */}
        {activeView === 'journey' && act === 'gateway' && !gateOpened && !hoveredTarget && (
          <div className="flex w-full items-end justify-center h-full pb-2">
            <div className="pointer-events-auto max-w-xl rounded-xl border border-white/15 bg-[#06070B]/75 px-6 py-4 backdrop-blur-xl text-center shadow-2xl">
              <div className="inline-flex items-center gap-2 font-mono-code text-[10px] tracking-[0.2em] text-[#FDE68A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                PW INSTITUTE OF INNOVATION · SANCTUARY GATE
              </div>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F4F0] uppercase">
                Welcome to PWIOI Tech Club
              </h1>
              <p className="mt-1.5 text-xs text-[#F4F4F0]/75">
                Move forward to open the Sanctuary Gate and explore our domains &amp; arenas.
              </p>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 font-mono-code text-[10px] text-[#F4F4F0]/85">
                <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                  <strong className="text-[#FDE68A]">W A S D</strong> / Arrows — Walk
                </span>
                <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                  <strong className="text-[#FDE68A]">SHIFT</strong> — Sprint
                </span>
                <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                  <strong className="text-[#FDE68A]">DRAG</strong> — Look 360°
                </span>
                <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                  <strong className="text-[#FDE68A]">SCROLL</strong> — Open Gate &amp; Glide
                </span>
              </div>

              <button
                onClick={() => onJumpToScroll(0.32)}
                className="mt-4 rounded bg-[#E11D48] px-5 py-2 font-mono-code text-[11px] font-semibold tracking-[0.18em] text-white hover:bg-[#F04E5E] transition cursor-pointer"
              >
                OPEN GATE &amp; ENTER →
              </button>
            </div>
          </div>
        )}

        {/* 1. HOVERING OVER THE 3D GATEWAY / PWIOI ARCHWAY */}
        {hoveredGateway && (
          <div className="flex w-full justify-start">
            <SpotlightCard className="pointer-events-none max-w-md p-5 animate-[fadeIn_0.2s_ease-out]">
              <div className="inline-flex items-center gap-2 font-mono-code text-[11px] tracking-[0.18em] text-[#F4F4F0]/75">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                {CLUB_INFO.chapter}
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#F4F4F0] leading-tight uppercase">
                {CLUB_INFO.headline}
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-[#F4F4F0]/75 leading-relaxed font-light">
                {CLUB_INFO.summary}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {CLUB_INFO.stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-lg border border-white/10 bg-[#0B0D14]/75 px-3 py-2"
                  >
                    <div className="font-display text-lg font-bold text-[#FDE68A]">
                      {st.value}
                    </div>
                    <div className="font-mono-code text-[10px] tracking-wider text-[#F4F4F0]/55">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 font-mono-code text-[10px] tracking-[0.16em] text-[#E11D48]">
                CLICK GATEWAY OR SCROLL TO ENTER DOMAINS →
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* 2. HOVERING OVER ONE OF THE 4 DOMAIN 3D PLINTHS */}
        {hoveredDomain && (
          <div
            className={`flex w-full ${
              hoveredDomain.position[0] < 0 ? 'justify-end' : 'justify-start'
            }`}
          >
            <SpotlightCard className="pointer-events-none w-full max-w-sm p-5">
              <div className="flex items-center gap-2 font-mono-code text-[11px] tracking-[0.18em] text-[#FDE68A]">
                {DOMAIN_ICONS[hoveredDomain.id]}
                <span>DOMAIN {hoveredDomain.code}</span>
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-[#F4F4F0] uppercase">
                {hoveredDomain.name}
              </h3>
              <p className="mt-1 text-xs font-medium text-[#FDE68A]/85">
                {hoveredDomain.tagline}
              </p>
              <p className="mt-2.5 text-xs text-[#F4F4F0]/75 leading-relaxed font-light">
                {hoveredDomain.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {hoveredDomain.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-white/12 bg-[#0B0D14] px-2 py-0.5 font-mono-code text-[10px] text-[#F4F4F0]/80"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <div className="mt-3 font-mono-code text-[10px] tracking-[0.16em] text-[#E11D48]">
                CLICK 3D MONOLITH TO OPEN FULL DOSSIER
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* 3. HOVERING OVER THE 3D CODING DOJO (LEFT) OR GARUDA EAGLE (RIGHT) */}
        {hoveredEvent && (
          <div
            className={`flex w-full ${
              hoveredEvent.id === 'coding-dojo' ? 'justify-end' : 'justify-start'
            }`}
          >
            <SpotlightCard className="pointer-events-none w-full max-w-sm p-5">
              <div className="inline-flex items-center gap-2 font-mono-code text-[10px] tracking-[0.16em] text-[#FDE68A]">
                {hoveredEvent.id === 'coding-dojo' ? (
                  <Swords className="w-3.5 h-3.5 text-[#E11D48]" />
                ) : (
                  <Feather className="w-3.5 h-3.5 text-[#FDE68A]" />
                )}
                <span>{hoveredEvent.eyebrow}</span>
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-[#F4F4F0] uppercase">
                {hoveredEvent.name}
              </h3>
              <p className="mt-1.5 text-xs text-[#F4F4F0]/75 leading-relaxed font-light">
                {hoveredEvent.description}
              </p>
              <div className="mt-3 rounded border border-white/10 bg-[#0B0D14]/75 p-2.5 text-[11px] space-y-1">
                <div>
                  <span className="text-[#F4F4F0]/50">Schedule:</span>{' '}
                  <span className="text-[#F4F4F0]">{hoveredEvent.schedule}</span>
                </div>
                <div>
                  <span className="text-[#F4F4F0]/50">Perks:</span>{' '}
                  <span className="text-[#FDE68A]">{hoveredEvent.perks}</span>
                </div>
              </div>
              <div className="mt-3 font-mono-code text-[10px] tracking-[0.16em] text-[#E11D48]">
                {hoveredEvent.id === 'coding-dojo'
                  ? 'CLICK DOJO TO STEP INSIDE →'
                  : 'CLICK EAGLE TO APPROACH →'}
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* 4. LOCKED DOMAIN DOSSIER (AFTER CLICKING A 3D PLINTH) */}
        {activeDomain && (
          <div className="flex w-full justify-end">
            <SpotlightCard className="pointer-events-auto w-full max-w-md p-6 custom-scroll max-h-[76vh] overflow-y-auto">
              <button
                onClick={() => onSelectView('journey')}
                className="mb-4 inline-flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 font-mono-code text-[11px] text-[#F4F4F0] hover:border-[#E11D48] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> BACK TO COURTYARD (ESC)
              </button>

              <div className="inline-flex items-center gap-2 font-mono-code text-[11px] tracking-[0.18em] text-[#FDE68A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                DOMAIN {activeDomain.code}
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F4F4F0] uppercase">
                {activeDomain.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#FDE68A]/90">
                {activeDomain.tagline}
              </p>
              <p className="mt-3 text-sm text-[#F4F4F0]/75 leading-relaxed font-light">
                {activeDomain.description}
              </p>

              <div className="mt-4">
                <div className="font-mono-code text-[10px] tracking-[0.16em] text-[#F4F4F0]/50 mb-2">
                  CORE STACK
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeDomain.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-white/12 bg-[#0B0D14] px-2.5 py-1 font-mono-code text-[11px] text-[#F4F4F0]/85"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-white/10 bg-[#0B0D14]/80 p-3.5 space-y-2 text-xs text-[#F4F4F0]/75">
                <div>
                  <span className="font-semibold text-[#F4F4F0]">Weekly Ritual:</span>{' '}
                  {activeDomain.ritual}
                </div>
                <div>
                  <span className="font-semibold text-[#F4F4F0]">Track Output:</span>{' '}
                  {activeDomain.output}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  onClick={() => openRegistration(`Apply to ${activeDomain.name}`)}
                  className="flex-1 rounded bg-[#E11D48] py-2.5 font-mono-code text-[11px] font-semibold tracking-[0.16em] text-white hover:bg-[#F04E5E] cursor-pointer"
                >
                  JOIN {activeDomain.shortName}
                </button>
                <button
                  onClick={() => {
                    onSelectView('journey');
                    onJumpToScroll(0.95);
                  }}
                  className="rounded border border-white/15 bg-white/5 px-3.5 py-2.5 font-mono-code text-[11px] text-[#F4F4F0] hover:border-[#FDE68A] cursor-pointer"
                >
                  EVENTS →
                </button>
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* 5. LOCKED EVENT DOSSIER (INSIDE CODING DOJO OR GARUDA CLOSE-UP) */}
        {activeEvent && (
          <div
            className={`flex w-full ${
              activeEvent.id === 'coding-dojo' ? 'justify-end' : 'justify-start'
            }`}
          >
            <SpotlightCard className="pointer-events-auto w-full max-w-md p-5 sm:p-6 custom-scroll max-h-[76vh] overflow-y-auto">
              <div className="flex items-center justify-between gap-2 mb-3">
                <button
                  onClick={() => onSelectView('journey')}
                  className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 font-mono-code text-[11px] text-[#F4F4F0] hover:border-[#E11D48] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> EXIT TO PLAZA
                </button>
                <button
                  onClick={() =>
                    onSelectView(
                      (activeEvent.id === 'coding-dojo' ? 'garuda' : 'coding-dojo') as EventId
                    )
                  }
                  className="font-mono-code text-[11px] text-[#FDE68A] hover:underline cursor-pointer"
                >
                  {activeEvent.id === 'coding-dojo' ? 'GARUDA →' : 'CODING DOJO →'}
                </button>
              </div>

              <div className="inline-flex items-center gap-2 font-mono-code text-[11px] tracking-[0.16em] text-[#FDE68A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                {activeEvent.eyebrow}
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F4F4F0] uppercase">
                {activeEvent.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#F4F4F0]/85">
                {activeEvent.tagline}
              </p>
              <p className="mt-3 text-xs sm:text-sm text-[#F4F4F0]/72 leading-relaxed font-light">
                {activeEvent.description}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-1.5 rounded-lg border border-white/10 bg-[#0B0D14]/80 p-3 text-xs">
                <div>
                  <span className="text-[#F4F4F0]/50">Schedule:</span>{' '}
                  <span className="text-[#F4F4F0] font-medium">{activeEvent.schedule}</span>
                </div>
                <div>
                  <span className="text-[#F4F4F0]/50">Format:</span>{' '}
                  <span className="text-[#F4F4F0] font-medium">{activeEvent.format}</span>
                </div>
                <div>
                  <span className="text-[#F4F4F0]/50">Bounty / Perks:</span>{' '}
                  <span className="text-[#FDE68A] font-semibold">{activeEvent.perks}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="font-mono-code text-[10px] tracking-[0.16em] text-[#F4F4F0]/50">
                  {activeEvent.id === 'coding-dojo' ? 'BELT PROGRESSION' : 'HACKATHON TRACKS'}
                </div>
                {activeEvent.tracks.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-white/10 bg-[#0B0D14]/70 px-3 py-2"
                  >
                    <div className="text-xs font-semibold text-[#F4F4F0]">{item.label}</div>
                    <div className="text-[11px] text-[#F4F4F0]/60">{item.meta}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => openRegistration(activeEvent.ctaLabel)}
                className="mt-5 w-full rounded bg-[#E11D48] py-2.5 font-mono-code text-[11px] font-semibold tracking-[0.18em] text-white hover:bg-[#F04E5E] cursor-pointer"
              >
                {activeEvent.ctaLabel.toUpperCase()}
              </button>
            </SpotlightCard>
          </div>
        )}
      </main>

      {/* ==================== MINIMAL BOTTOM DEPTH SCRUBBER & GAME CONTROLS ==================== */}
      <footer className="pointer-events-auto mx-auto flex w-full max-w-3xl items-center gap-4 rounded-xl border border-white/10 bg-[#06070B]/75 px-4 py-2 backdrop-blur-xl">
        <span className="font-mono-code text-[10px] tracking-[0.14em] text-[#F4F4F0]/80 shrink-0">
          {activeView === 'journey'
            ? hoveredTarget
              ? 'CLICK OBJECT TO ENTER'
              : navMode === 'free'
                ? 'WASD MOVE · SHIFT SPRINT · DRAG LOOK'
                : act === 'gateway'
                  ? 'WASD WALK · SCROLL ZOOM · HOVER OBJECTS'
                  : act === 'domains'
                    ? 'WASD WALK · HOVER PLINTHS'
                    : 'WASD WALK · HOVER DOJO OR EAGLE'
            : activeView.toUpperCase()}
        </span>

        <input
          ref={scrubberInputRef}
          type="range"
          min={0}
          max={100}
          defaultValue={0}
          onChange={(e) => {
            onSelectView('journey');
            onJumpToScroll(Number(e.target.value) / 100);
          }}
          aria-label="3D Depth Navigation"
          className="w-full accent-[#E11D48] cursor-pointer h-1.5 rounded-full bg-white/15"
        />

        <span
          ref={scrubberPctRef}
          className="font-mono-code text-[11px] text-[#FDE68A] w-9 text-right shrink-0"
        >
          0%
        </span>

        {activeView === 'journey' && act !== 'events' && (
          <button
            onClick={() => onJumpToScroll(act === 'gateway' ? 0.42 : 0.95)}
            title="Move deeper"
            className="rounded border border-white/15 bg-white/5 p-1 text-[#F4F4F0]/80 hover:border-[#E11D48] cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        )}
      </footer>

      {/* ==================== REGISTRATION MODAL ==================== */}
      {modalTitle && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <SpotlightCard className="w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#F4F4F0] uppercase">
                {modalTitle}
              </h3>
              <button
                onClick={() => setModalTitle(null)}
                className="rounded p-1 text-[#F4F4F0]/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="rounded-lg border border-[#FDE68A]/30 bg-[#0B0D14] p-4 text-center">
                <div className="font-mono-code text-xs font-bold text-[#FDE68A]">
                  ✓ TRANSMISSION RECEIVED
                </div>
                <p className="mt-2 text-xs text-[#F4F4F0]/75">
                  Your pass is reserved. Watch your PWIOI inbox for your Discord invite and session schedule.
                </p>
                <button
                  onClick={() => setModalTitle(null)}
                  className="mt-4 rounded bg-[#E11D48] px-4 py-2 font-mono-code text-[11px] font-semibold text-white cursor-pointer"
                >
                  RETURN TO SITE
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block font-mono-code text-[10px] tracking-wider text-[#F4F4F0]/60 mb-1">
                    FULL NAME
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Aarav Sharma"
                    className="w-full rounded border border-white/15 bg-[#06070B] px-3 py-2 text-xs text-[#F4F4F0] outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="block font-mono-code text-[10px] tracking-wider text-[#F4F4F0]/60 mb-1">
                    PW IOI EMAIL
                  </label>
                  <input
                    required
                    type="email"
                    placeholder="name@pwioi.com"
                    className="w-full rounded border border-white/15 bg-[#06070B] px-3 py-2 text-xs text-[#F4F4F0] outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="block font-mono-code text-[10px] tracking-wider text-[#F4F4F0]/60 mb-1">
                    PRIMARY DOMAIN
                  </label>
                  <select className="w-full rounded border border-white/15 bg-[#06070B] px-3 py-2 text-xs text-[#F4F4F0] outline-none focus:border-[#E11D48]">
                    {DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded bg-[#E11D48] py-2.5 font-mono-code text-[11px] font-semibold tracking-[0.16em] text-white hover:bg-[#F04E5E] cursor-pointer"
                >
                  SUBMIT APPLICATION ↗
                </button>
              </form>
            )}
          </SpotlightCard>
        </div>
      )}
    </div>
  );
}
