import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Code2,
  Compass,
  Cpu,
  Feather,
  GitBranch,
  Layers,
  Sparkles,
  Swords,
  Terminal,
  X,
} from 'lucide-react';
import {
  ActiveView,
  CLUB_INFO,
  DOMAINS,
  DomainId,
  EVENTS,
  EventId,
} from '../data/clubData';
import { DecryptedText, MagnetButton, SpotlightCard } from './ReactBitsUI';

interface HudOverlayProps {
  scrollProgress: number;
  activeView: ActiveView;
  onJumpToScroll: (progress: number) => void;
  onSelectView: (view: ActiveView) => void;
}

const DOMAIN_ICONS: Record<DomainId, React.ReactNode> = {
  'web-dev': <Layers className="w-4 h-4 text-sky-400" />,
  cp: <Terminal className="w-4 h-4 text-emerald-400" />,
  aiml: <Cpu className="w-4 h-4 text-purple-400" />,
  'open-source': <GitBranch className="w-4 h-4 text-amber-400" />,
};

export function HudOverlay({
  scrollProgress,
  activeView,
  onJumpToScroll,
  onSelectView,
}: HudOverlayProps) {
  const [modalTitle, setModalTitle] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const act =
    scrollProgress < 0.23
      ? 'gateway'
      : scrollProgress < 0.64
        ? 'domains'
        : 'events';

  const activeDomain = DOMAINS.find((d) => d.id === activeView) || null;
  const activeEvent =
    activeView === 'coding-dojo' || activeView === 'garuda'
      ? EVENTS[activeView]
      : null;

  const openRegistration = (title: string) => {
    setSubmitted(false);
    setModalTitle(title);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* ==================== TOP GLASS NAVBAR ==================== */}
      <header className="pointer-events-auto mx-auto flex w-full max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2.5 backdrop-blur-xl shadow-lg">
        <button
          onClick={() => {
            onSelectView('journey');
            onJumpToScroll(0);
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 group-hover:bg-sky-500/25 transition">
            <Code2 className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display text-sm font-bold tracking-wider text-white">
              PWIOI <span className="text-sky-400">//</span> TECH CLUB
            </div>
            <div className="font-mono-code text-[10px] tracking-widest text-slate-400">
              PW INSTITUTE OF INNOVATION
            </div>
          </div>
        </button>

        {/* Navigation Waypoints */}
        <nav className="hidden md:flex items-center gap-1.5 rounded-xl bg-white/5 p-1 border border-white/10">
          {[
            {
              label: 'Gateway',
              active: activeView === 'journey' && act === 'gateway',
              onClick: () => {
                onSelectView('journey');
                onJumpToScroll(0);
              },
            },
            {
              label: 'Club & Domains',
              active:
                (activeView === 'journey' && act === 'domains') || Boolean(activeDomain),
              onClick: () => {
                onSelectView('journey');
                onJumpToScroll(0.42);
              },
            },
            {
              label: 'Events Plaza',
              active: activeView === 'journey' && act === 'events',
              onClick: () => {
                onSelectView('journey');
                onJumpToScroll(0.95);
              },
            },
            {
              label: 'Coding Dojo',
              active: activeView === 'coding-dojo',
              onClick: () => onSelectView('coding-dojo'),
            },
            {
              label: 'Garuda',
              active: activeView === 'garuda',
              onClick: () => onSelectView('garuda'),
            },
          ].map((nav) => (
            <button
              key={nav.label}
              onClick={nav.onClick}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                nav.active
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </nav>

        <MagnetButton
          onClick={() => openRegistration('Join PWIOI Tech Club')}
          className="rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(56,189,248,0.35)] hover:brightness-110"
        >
          Join Club
        </MagnetButton>
      </header>

      {/* ==================== CENTER DYNAMIC STAGE HUD ==================== */}
      <main className="relative mx-auto flex w-full max-w-7xl flex-1 items-center justify-between py-4">
        {/* ACT 0: GATEWAY HERO */}
        {activeView === 'journey' && act === 'gateway' && (
          <div className="flex w-full flex-col items-start justify-between h-full py-4">
            <div className="pointer-events-auto max-w-lg rounded-2xl border border-white/10 bg-slate-950/45 p-5 backdrop-blur-md">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-mono-code text-sky-300">
                <Sparkles className="w-3.5 h-3.5" />
                <DecryptedText text="INTERACTIVE 3D SANCTUARY" />
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
                <span className="shiny-text">Enter the PWIOI</span>
                <br />
                Engineering Nexus
              </h1>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Scroll to fly straight through the portal into our four technical guilds and step inside our flagship 3D arenas.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <MagnetButton
                  onClick={() => onJumpToScroll(0.42)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-950 px-4 py-2.5 text-xs font-bold hover:bg-sky-100"
                >
                  Zoom Into Domains
                  <ArrowRight className="w-3.5 h-3.5" />
                </MagnetButton>
                <button
                  onClick={() => onJumpToScroll(0.95)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                >
                  Skip to Events Plaza
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ACT 1: CLUB INFO & 4 DOMAINS */}
        {activeView === 'journey' && act === 'domains' && (
          <div className="flex w-full flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <SpotlightCard className="pointer-events-auto max-w-md p-5">
              <div className="font-mono-code text-[11px] tracking-widest text-sky-400">
                01 // ABOUT PWIOI TECH CLUB
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
                {CLUB_INFO.motto}
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {CLUB_INFO.summary}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {CLUB_INFO.stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                  >
                    <div className="font-display text-lg font-bold text-white">
                      {st.value}
                    </div>
                    <div className="text-[11px] text-slate-400">{st.label}</div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Right-side Quick Domain Selector */}
            <SpotlightCard className="pointer-events-auto w-full lg:w-80 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-mono-code text-[11px] tracking-wider text-slate-400">
                  04 CORE DOMAINS
                </span>
                <span className="text-[10px] text-sky-400">Click 3D monolith or card</span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                {DOMAINS.map((dom) => (
                  <button
                    key={dom.id}
                    onClick={() => onSelectView(dom.id)}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left hover:border-white/25 hover:bg-white/[0.08] transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      {DOMAIN_ICONS[dom.id]}
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {dom.name}
                        </div>
                        <div className="text-[10px] text-slate-400 line-clamp-1">
                          {dom.leadTitle}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition" />
                  </button>
                ))}
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* ACT 2: EVENTS PLAZA (CODING DOJO LEFT & GARUDA EAGLE RIGHT) */}
        {activeView === 'journey' && act === 'events' && (
          <div className="flex w-full flex-col justify-between h-full">
            <div className="pointer-events-auto mx-auto mt-1 rounded-full border border-white/15 bg-slate-950/70 px-4 py-1.5 backdrop-blur-xl text-center">
              <span className="font-mono-code text-[11px] tracking-widest text-amber-300">
                EVENTS SANCTUARY // CLICK THE DOJO (LEFT) OR EAGLE (RIGHT) TO ENTER
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 pb-2">
              <SpotlightCard
                spotlightColor="rgba(249, 115, 22, 0.24)"
                onClick={() => onSelectView('coding-dojo')}
                className="pointer-events-auto max-w-xs p-4 cursor-pointer hover:border-orange-400/40"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] text-orange-400">
                    <Swords className="w-3.5 h-3.5" /> LEFT WING LANDMARK
                  </span>
                  <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] text-orange-300">
                    Step Inside
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                  The Coding Dojo
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Enter through the sliding shoji doors for live 1v1 algorithmic katas & belt duels.
                </p>
              </SpotlightCard>

              <SpotlightCard
                spotlightColor="rgba(245, 158, 11, 0.25)"
                onClick={() => onSelectView('garuda')}
                className="pointer-events-auto max-w-xs p-4 cursor-pointer hover:border-amber-400/40 sm:text-right"
              >
                <div className="flex items-center justify-between sm:flex-row-reverse">
                  <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] text-amber-400">
                    <Feather className="w-3.5 h-3.5" /> RIGHT WING LANDMARK
                  </span>
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">
                    Inspect Eagle
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                  Garuda Flagship
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Approach the perched Eagle monument for PWIOI’s 36-hour summit & national hackathon.
                </p>
              </SpotlightCard>
            </div>
          </div>
        )}

        {/* FOCUSED DOMAIN DOSSIER */}
        {activeDomain && (
          <div className="flex w-full justify-end">
            <SpotlightCard
              spotlightColor={`${activeDomain.accentHex}33`}
              className="pointer-events-auto w-full max-w-md p-6 custom-scroll max-h-[76vh] overflow-y-auto"
            >
              <button
                onClick={() => onSelectView('journey')}
                className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Nexus (Esc)
              </button>

              <div
                className="font-mono-code text-[11px] tracking-widest"
                style={{ color: activeDomain.accentHex }}
              >
                {activeDomain.badgeText}
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
                <DecryptedText text={activeDomain.name} />
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-300">
                {activeDomain.tagline}
              </p>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                {activeDomain.description}
              </p>

              <div className="mt-4">
                <div className="text-[11px] font-mono-code text-slate-400 mb-2">
                  CORE STACK & TOOLING
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeDomain.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2">
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Weekly Ritual:</span>{' '}
                  {activeDomain.weeklyRitual}
                </div>
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Output:</span>{' '}
                  {activeDomain.projectsCount}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <MagnetButton
                  onClick={() => openRegistration(`Apply to ${activeDomain.name}`)}
                  className="flex-1 rounded-xl bg-white text-slate-950 py-2.5 text-xs font-bold hover:bg-sky-100"
                >
                  Join {activeDomain.shortName}
                </MagnetButton>
                <button
                  onClick={() => {
                    onSelectView('journey');
                    onJumpToScroll(0.95);
                  }}
                  className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Events →
                </button>
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* FOCUSED EVENT DOSSIER (CODING DOJO OR GARUDA) */}
        {activeEvent && (
          <div
            className={`flex w-full ${
              activeEvent.id === 'coding-dojo' ? 'justify-end' : 'justify-start'
            }`}
          >
            <SpotlightCard
              spotlightColor={`${activeEvent.accentHex}38`}
              className="pointer-events-auto w-full max-w-md p-5 sm:p-6 custom-scroll max-h-[76vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <button
                  onClick={() => onSelectView('journey')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Exit to Plaza (Esc)
                </button>
                <button
                  onClick={() =>
                    onSelectView(
                      (activeEvent.id === 'coding-dojo' ? 'garuda' : 'coding-dojo') as EventId
                    )
                  }
                  className="text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  Switch to {activeEvent.id === 'coding-dojo' ? 'Garuda →' : 'Coding Dojo →'}
                </button>
              </div>

              <div
                className="font-mono-code text-[11px] tracking-widest"
                style={{ color: activeEvent.accentHex }}
              >
                {activeEvent.kanjiOrSub}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                <DecryptedText text={activeEvent.name} />
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-300">
                {activeEvent.tagline}
              </p>
              <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activeEvent.description}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs">
                <div>
                  <span className="text-slate-400">Schedule:</span>{' '}
                  <span className="text-white font-medium">{activeEvent.schedule}</span>
                </div>
                <div>
                  <span className="text-slate-400">Format:</span>{' '}
                  <span className="text-white font-medium">{activeEvent.format}</span>
                </div>
                <div>
                  <span className="text-slate-400">Bounty / Perks:</span>{' '}
                  <span className="text-amber-300 font-semibold">
                    {activeEvent.prizeOrPerks}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="font-mono-code text-[10px] tracking-wider text-slate-400">
                  {activeEvent.id === 'coding-dojo' ? 'BELT PROGRESSION' : 'HACKATHON TRACKS'}
                </div>
                {activeEvent.tracksOrBelts.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                  >
                    <div className="text-xs font-semibold text-white">{item.label}</div>
                    <div className="text-[11px] text-slate-400">{item.meta}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2">
                <div className="font-mono-code text-[10px] tracking-wider text-slate-400">
                  ARENA HIGHLIGHTS
                </div>
                {activeEvent.highlights.map((h) => (
                  <div key={h.title} className="text-xs text-slate-300">
                    <span className="font-semibold text-white">• {h.title}:</span>{' '}
                    {h.detail}
                  </div>
                ))}
              </div>

              <div className="mt-5">
                <MagnetButton
                  onClick={() => openRegistration(activeEvent.ctaLabel)}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] hover:brightness-110"
                >
                  {activeEvent.ctaLabel}
                </MagnetButton>
              </div>
            </SpotlightCard>
          </div>
        )}
      </main>

      {/* ==================== BOTTOM SCROLL-DEPTH HUD SCRUBBER ==================== */}
      <footer className="pointer-events-auto mx-auto flex w-full max-w-3xl items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/65 px-4 py-2.5 backdrop-blur-xl">
        <div className="flex items-center gap-2 text-xs text-slate-300 shrink-0">
          <Compass className="w-4 h-4 text-sky-400" />
          <span className="font-mono-code text-[11px]">
            {activeView === 'journey'
              ? act === 'gateway'
                ? 'SCROLL TO ZOOM IN'
                : act === 'domains'
                  ? 'ACT II • DOMAINS'
                  : 'ACT III • EVENTS'
              : activeView.toUpperCase()}
          </span>
        </div>

        {/* Interactive Depth Scrubber */}
        <div className="relative flex-1 flex items-center">
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(scrollProgress * 100)}
            onChange={(e) => {
              onSelectView('journey');
              onJumpToScroll(Number(e.target.value) / 100);
            }}
            aria-label="3D Depth Navigation"
            className="w-full accent-sky-400 cursor-pointer h-1.5 rounded-full bg-white/15"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono-code text-[11px] text-sky-300 w-10 text-right">
            {Math.round(scrollProgress * 100)}%
          </span>
          {activeView === 'journey' && scrollProgress < 0.92 && (
            <button
              onClick={() => onJumpToScroll(Math.min(1, scrollProgress + 0.35))}
              title="Zoom deeper"
              className="rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </footer>

      {/* ==================== REGISTRATION MODAL ==================== */}
      {modalTitle && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <SpotlightCard className="w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-white">{modalTitle}</h3>
              <button
                onClick={() => setModalTitle(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-center">
                <div className="font-display text-base font-bold text-emerald-300">
                  Transmission Logged!
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  We have recorded your PWIOI Tech Club interest. Check your campus email for orientation & arena invites.
                </p>
                <button
                  onClick={() => setModalTitle(null)}
                  className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  Return to 3D Nexus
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
                  <label className="block text-[11px] text-slate-400 mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">PWIOI Email / Roll ID</label>
                  <input
                    required
                    type="email"
                    placeholder="name@pwioi.com"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Primary Guild</label>
                  <select className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400">
                    {DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                >
                  Confirm Registration
                </button>
              </form>
            )}
          </SpotlightCard>
        </div>
      )}
    </div>
  );
}
