import { clubIndex, rooms } from './three/floors';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Gamepad2,
  Map,
  Maximize,
  Menu,
  Minimize,
  Mouse,
} from 'lucide-react';
import { exhibits } from './three/garudaHall';
import type { Walk } from './three/walk';
import { World } from './components/World';
import { PanelContent } from './components/PanelContent';
import { CLUB_INFO, DOMAINS, EVENTS, type DomainInfo } from './data/clubData';
import { places, type Panel } from './data/world';

const DojoSession = lazy(() => import('./dojo/DojoSession'));
function locationIndex() {
  return Math.max(
    0,
    places.findIndex((p) => '#' + p.id === location.hash),
  );
}

function getSolved(): number[] {
  try {
    const saved = JSON.parse(localStorage.getItem('pwioi:seals') || '[]');
    return places.flatMap((p, i) => (Array.isArray(saved) && saved.includes(p.id) ? [i] : []));
  } catch {
    return [];
  }
}

function Sound() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  return (
    <button
      className="sound"
      aria-label="Forest sounds"
      aria-pressed={playing}
      onClick={async () => {
        const player = audio.current!;
        if (!player.paused) return player.pause();
        try {
          setError(false);
          await player.play();
        } catch {
          setError(true);
        }
      }}
    >
      <audio
        ref={audio}
        src="/forest.mp3"
        loop
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <span className="wave" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="sound-label">{error ? 'Retry' : playing ? 'Sound on' : 'Sound off'}</span>
    </button>
  );
}

export function App() {
  const [index, setIndex] = useState(locationIndex);
  const [panel, setPanel] = useState<Panel>(null);
  const [domain, setDomain] = useState<DomainInfo>();
  const [exhibit, setExhibit] = useState(-1);
  const inspect = useCallback((id: number) => {
    setDomain(undefined);
    setEventsOpen(false);
    setPanel(exhibits[id].panel);
  }, []);
  const [desk, setDesk] = useState(-1);
  const [editor, setEditor] = useState(-1);
  function stand() {
    walker.current?.stand();
    setEditor(-1);
  }
  const [project, setProject] = useState('');
  const [nearby, setNearby] = useState(-1);
  const openDomain = useCallback((id: number) => {
    setDomain(DOMAINS[id]);
    setPanel('detail');
  }, []);
  const [solved, setSolved] = useState(getSolved);
  const [full, setFull] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const eventsNav = useRef<HTMLDivElement>(null);
  const place = places[index];
  const event = index === 3 ? EVENTS['coding-dojo'] : index === 4 ? EVENTS.garuda : undefined;
  const [walking, setWalking] = useState(index === clubIndex);
  const [floor, setFloor] = useState(0);
  const inClub = index === clubIndex;
  const info = useCallback(() => {
    if (walker.current?.inClub()) setPanel('room');
    else walker.current?.toggleInfo();
  }, []);
  const [request, setRequest] = useState<{ to: number; free?: boolean }>({ to: index });
  const walker = useRef<Walk | null>(null);
  const scrollTarget = useRef(index);
  const beacon = useRef<HTMLButtonElement>(null);
  const notify = useCallback((to: number, free: boolean, level = 0) => {
    setFloor(level);
    setWalking(free);
    setIndex(to);
    setDomain(undefined);
    if (!walker.current?.isNavigating) scrollTarget.current = to;
    if (locationIndex() !== to) history.replaceState(null, '', '#' + places[to].id);
  }, []);
  const garuda = index === 4;
  const travel = useCallback((to: number) => {
    if (!places[to]) return;
    setEventsOpen(false);
    setEditor(-1);
    setPanel(null);
    scrollTarget.current = to;
    if (locationIndex() !== to) history.pushState(null, '', '#' + places[to].id);
    setRequest({ to });
  }, []);
  const scrollNavigate = useCallback((direction: number) => {
    const current = walker.current?.navigationIndex ?? scrollTarget.current;
    const next = Math.max(0, Math.min(places.length - 1, current + Math.sign(direction)));
    scrollTarget.current = current;
    if (next !== current) travel(next);
  }, [travel]);

  useEffect(() => {
    function onHash() {
      travel(locationIndex());
    }
    function onFull() {
      setFull(!!document.fullscreenElement);
    }
    function dismiss(e: Event) {
      if (!eventsNav.current?.contains(e.target as Node)) setEventsOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (walker.current?.atDesk) {
        if (e.key === 'Escape' && !document.querySelector('dialog[open]')) stand();
        return;
      }
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') setEventsOpen(false);
      if (e.code === 'KeyM') setPanel('map');
      if (e.code === 'KeyE') setPanel('quest');
      if (e.key === '?') setPanel('controls');
      if (e.code === 'KeyF') info();
    }
    window.addEventListener('hashchange', onHash);
    document.addEventListener('fullscreenchange', onFull);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('fullscreenchange', onFull);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', onKey);
    };
  }, [travel, info]);

  function solve() {
    const updated = [...solved, index];
    setSolved(updated);
    try {
      localStorage.setItem('pwioi:seals', JSON.stringify(updated.map((i) => places[i].id)));
    } catch {
      /* Still keep progress for this visit. */
    }
  }

  return (
    <div className={'app ' + place.id + (walking ? ' walking' : '')}>
      <World
        onScrollNavigate={scrollNavigate}
        onExhibit={setExhibit}
        onInspect={inspect}
        onDesk={setDesk}
        onEditor={setEditor}
        onProject={setProject}
        onNearby={setNearby}
        onDomain={openDomain}
        walker={walker}
        request={request}
        notify={notify}
        paused={!!panel || editor >= 0}
        beacon={beacon}
      />
      <header>
        <button className="brand" onClick={() => travel(0)} aria-label="PW IOI Tech Club home">
          <img src="/mark.svg" alt="" />
          <span>
            PW IOI<small>Tech Club</small>
          </span>
        </button>
        <nav aria-label="Main">
          {places.slice(0, 3).map((p, i) => (
            <button key={p.id} aria-current={index === i ? 'page' : undefined} onClick={() => travel(i)}>
              {p.section}
            </button>
          ))}
          <div ref={eventsNav}>
            <button
              aria-current={event ? 'page' : undefined}
              aria-expanded={eventsOpen}
              onClick={() => setEventsOpen(!eventsOpen)}
            >
              Programs <ChevronDown size={14} />
            </button>
            {eventsOpen && (
              <div className="events-menu">
                <button onClick={() => travel(3)}>
                  Coding Dojo <ChevronRight size={15} />
                </button>
                <button onClick={() => travel(4)}>
                  Garuda Hall <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
          <button onClick={() => travel(clubIndex)} aria-current={inClub ? 'page' : undefined}>
            Clubhouse
          </button>
        </nav>
        <div className="header-actions">
          <button className="outline" onClick={() => setPanel('join')}>
            Join the Club <ArrowUpRight size={17} />
          </button>
          <button className="mobile-menu" aria-label="Open menu" onClick={() => setPanel('menu')}>
            <Menu />
          </button>
        </div>
      </header>

      <main hidden={walking} key={index} aria-label={place.name}>
        <section className="hero">
          <span className="kicker">
            {index === 0
              ? CLUB_INFO.institute
              : index === 1
                ? 'About the club'
                : index === 2
                  ? 'Our domains'
                  : index === 3
                    ? 'Weekly event'
                    : 'Club programs'}
          </span>
          {index === 0 && (
            <>
              <h1>
                PW IOI
                <br />
                Tech Club<span>.</span>
              </h1>
              <p>A student-led community of developers, creators, and problem solvers at PW IOI.</p>
              <div className="actions">
                <button className="primary" onClick={() => setRequest({ to: 1, free: true })}>
                  Enter the World <ArrowRight size={20} />
                </button>
                <button className="controls" onClick={() => setPanel('controls')}>
                  <Gamepad2 size={23} strokeWidth={1.6} /> Controls
                </button>
              </div>
            </>
          )}
          {index === 1 && (
            <>
              <h1>
                The Club<span>.</span>
              </h1>
              <p>
                After class, we meet in the lab to build campus apps, train models, and tackle programming
                contests together.
              </p>
              <div className="stats">
                {CLUB_INFO.stats.map((stat) => (
                  <div key={stat.label}>
                    <b>{stat.value}</b>
                    {stat.label}
                  </div>
                ))}
              </div>
              <button className="primary" onClick={() => travel(2)}>
                Explore Domains <ArrowRight size={20} />
              </button>
            </>
          )}
          {index === 2 && (
            <>
              <h1>
                Domains<span>.</span>
              </h1>
              <div className="domains-list">
                {DOMAINS.map((d, id) => (
                  <button key={d.id} onClick={() => openDomain(id)}>
                    <small>{d.code}</small> {d.name}
                    <ArrowUpRight size={18} />
                  </button>
                ))}
              </div>
            </>
          )}
          {inClub && (
            <button className="primary" onClick={() => setPanel('room')}>
              Explore clubhouse
            </button>
          )}
          {event && (
            <>
              <h1>
                {garuda ? (
                  <>
                    Garuda
                    <br />
                    Hall
                  </>
                ) : (
                  'Coding Dojo'
                )}
                <span>.</span>
              </h1>
              <p>
                {index === 3
                  ? 'Walk up to any computer and press R to sit down. Solve coding challenges, test your code and compete on the leaderboard.'
                  : 'Join a project team at Core Builders or request a guided session with Voyagers. Walk up to either desk and press R.'}
              </p>
              <div className="actions">
                <button className="primary" onClick={() => setPanel(garuda ? 'builders' : 'detail')}>
                  {garuda ? 'Core Builders' : 'Event Details'} <ArrowUpRight size={18} />
                </button>
                <button className="controls" onClick={() => (garuda ? setPanel('voyagers') : travel(4))}>
                  {garuda ? 'Voyagers' : 'Garuda'} <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </section>
      </main>
      <button
        ref={beacon}
        className={'beacon' + (solved.includes(index) ? ' solved' : '')}
        onClick={() => setPanel('quest')}
        aria-label={'Challenge at ' + place.name}
      >
        <span>{solved.includes(index) ? <Check size={15} /> : <i />}</span>
        <small>
          {solved.includes(index) ? 'Seal collected' : 'Try challenge'} <kbd>E</kbd>
        </small>
      </button>
      <footer>
        <button
          className="location"
          onClick={() => setPanel('map')}
          aria-label={'World map, ' + place.name}
        >
          <span className="map-icon">
            <Map size={21} strokeWidth={1.6} />
          </span>
          <span aria-live="polite">
            <small>
              {inClub ? (
                'Clubhouse  /  0' + (floor + 1) + 'F'
              ) : (
                <>
                  Location 0{index + 1} <em>/ 0{places.length}</em>
                </>
              )}
            </small>
            {inClub ? rooms[floor] : place.name}
          </span>
        </button>
        <button
          className="scroll"
          aria-label={walking ? 'View location info' : 'Walking controls'}
          onClick={() => (walking ? info() : setPanel('controls'))}
        >
          {walking ? <Gamepad2 size={20} /> : <Mouse size={20} />}
          <span>
            {walking
              ? inClub
                ? 'Room guide'
                : 'View ' +
                  (index === 0
                    ? 'home'
                    : index === 1
                      ? 'club'
                      : index === 2
                        ? 'domains'
                        : garuda
                          ? 'hall'
                          : 'event')
              : 'WASD to walk · Move mouse to look'}
          </span>
          {walking && <kbd>F</kbd>}
        </button>
        <div className="tools">
          <Sound />
          {document.fullscreenEnabled && (
            <>
              <div className="divider" />
              <button
                className="fullscreen"
                aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
                onClick={() => {
                  if (full) void document.exitFullscreen();
                  else void document.documentElement.requestFullscreen();
                }}
              >
                {full ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>
            </>
          )}
        </div>
      </footer>
      {walking && exhibit >= 0 && (
        <button className="inspect garuda-action" onClick={() => inspect(exhibit)}>
          <kbd>R</kbd>
          {exhibits[exhibit].label}
          <ArrowRight size={16} />
        </button>
      )}
      {walking && desk >= 0 && (
        <button className="inspect dojo-seat" onClick={() => walker.current?.sit(desk)}>
          <kbd>R</kbd> Sit at computer 0{desk + 1} <ArrowRight size={16} />
        </button>
      )}
      {editor >= 0 && (
        <Suspense fallback={<div className="inspect">Starting editor…</div>}>
          <DojoSession station={editor} leave={stand} />
        </Suspense>
      )}
      {walking && project && (
        <button className="inspect" onClick={() => walker.current?.switchDemo()}>
          <kbd>R</kbd>
          {project} <ArrowRight size={16} />
        </button>
      )}
      {walking && nearby >= 0 && (
        <button className="inspect" onClick={() => openDomain(nearby)}>
          <kbd>R</kbd> {DOMAINS[nearby].name} <ArrowUpRight size={16} />
        </button>
      )}
      {panel && (
        <PanelContent
          key={panel}
          floor={floor}
          panel={panel}
          setPanel={setPanel}
          travel={travel}
          index={index}
          solved={solved}
          solve={solve}
          domain={domain}
          event={event}
        />
      )}
    </div>
  );
}

export default App;
