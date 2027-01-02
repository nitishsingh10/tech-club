import { gifts, type Guide } from './data/guides';
import {
  completed,
  activeQuest,
  nextLead,
  acceptWatch,
  ready,
  observatoryOpen,
  discover,
  order,
  readJournal,
  saveJournal,
  type Journal,
  type Action,
  carry,
  lightBeacon,
  relayTime,
  type Run,
} from './data/mysteries';
import './components/atlas.css';
import { inWestForest } from './three/layout';
import { WorldAudio } from './three/worldAudio';
import { clubIndex, rooms } from './three/floors';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronsUp,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Gamepad2,
  Footprints,
  Info,
  CircleHelp,
  Map,
  Maximize,
  Menu,
  Minimize,
  Mouse,
} from 'lucide-react';
import { exhibits } from './three/garudaHall';
import { checkpoints, type ExploreMode, type Walk, type Focus, type Visit } from './three/walk';
import { World } from './components/World';
import { CLUB_INFO, DOMAINS, EVENTS } from './data/clubData';
import { places, type Panel } from './data/world';

const PanelContent = lazy(async () => ({
  default: (await import('./components/PanelContent')).PanelContent,
}));
const DojoSession = lazy(() => import('./dojo/DojoSession'));
function locationIndex() {
  return Math.max(
    0,
    places.findIndex((p) => '#' + p.id === location.hash),
  );
}

function Sound({ audio }: { audio: WorldAudio }) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  return (
    <button
      className="sound"
      aria-label="World sounds"
      aria-pressed={playing}
      aria-busy={loading}
      disabled={loading}
      onClick={async () => {
        setError(false);
        setLoading(true);
        try {
          await audio.setEnabled(!playing);
          setPlaying(!playing);
        } catch {
          audio.dispose();
          setError(true);
        } finally {
          setLoading(false);
        }
      }}
    >
      <span className="wave" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="sound-label">
        {error ? 'Retry' : loading ? 'Loading…' : playing ? 'Sound on' : 'Sound off'}
      </span>
    </button>
  );
}

export function App() {
  const [audio] = useState(() => new WorldAudio());
  useEffect(() => {
    document.addEventListener('visibilitychange', audio.visibility);
    return () => {
      document.removeEventListener('visibilitychange', audio.visibility);
      audio.dispose();
    };
  }, [audio]);
  const [index, setIndex] = useState(locationIndex);
  const [panel, setPanel] = useState<Panel>(null);
  const [focus, setFocus] = useState<Focus | undefined>(index === clubIndex ? 'lounge' : undefined);
  const [mode, setMode] = useState<ExploreMode>('tour');
  const touring = mode === 'tour';
  const domain = DOMAINS.find((d) => d.id === focus);
  const checkpoint = checkpoints.findIndex((stop) => stop.to === index && stop.focus === focus);
  const [exhibit, setExhibit] = useState(-1);
  const inspect = useCallback((id: number) => {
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
    setEventsOpen(false);
    setRequest({ to: 2, focus: DOMAINS[id].id });
  }, []);
  const [journal, setJournal] = useState(readJournal);
  const [exploring, setExploring] = useState(false);
  const quests = exploring && journal.contracts !== 0;
  const [speaker, setSpeaker] = useState<Guide>('akari');
  function talk(id: Guide) {
    setSpeaker(id);
    setPanel('conversation');
  }
  const [relic, setRelic] = useState<Action | null>(null);
  const run = useRef<(Run & { trip: number }) | null>(null);
  const [terrain, setTerrain] = useState('');
  const terrainRef = useRef('');
  const [timer, setTimer] = useState('');
  function missionFrame(walk: Walk, dt: number) {
    const roof = walk.rooftop;
    const label = inWestForest(walk.pos.x, walk.pos.y)
      ? 'Forest'
      : walk.inObservatory
        ? 'Moon Observatory'
        : walk.climbing
          ? 'Rope'
          : roof
            ? roof.x === 0
              ? 'Clubhouse roof'
              : roof.x < 0
                ? 'Dojo roof'
                : 'Garuda roof'
            : walk.inCave
              ? 'Hidden grotto'
              : '';
    if (terrainRef.current !== label) {
      terrainRef.current = label;
      setTerrain(label);
    }
    if (!run.current) return;
    const result =
      walk.exploring && run.current.trip === walk.trip
        ? carry(run.current, dt, walk.pos.x, walk.pos.y)
        : 'lost';
    if (typeof result === 'string') {
      run.current = null;
      setTimer('');
      if (result === 'won') {
        record({ ...journal, relay: true });
        audio.strike(true);
      } else if (walk.exploring) setNotice({ text: 'The ember faded · Return to the torch to retry' });
    } else {
      run.current = { ...result, trip: walk.trip };
      setTimer(
        ['West ring', 'East ring', 'Cross the bridge', 'Reach the gate'][result.step] +
          ' · ' +
          Math.ceil(result.left) +
          's',
      );
    }
  }
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!notice || panel) return;
    const timer = window.setTimeout(() => setNotice(null), 3400);
    return () => window.clearTimeout(timer);
  }, [notice, panel]);
  function record(next: Journal) {
    const before = completed(journal);
    const earned = completed(next).findIndex((yes, i) => yes && !before[i]);
    if (earned >= 0) {
      if (earned !== activeQuest(journal)) return;
      setNotice({
        text: gifts[earned][0] + ' earned · ' + nextLead(next),
      });
    }
    saveJournal(next);
    setJournal(next);
  }
  function interact(id: Action) {
    const walk = walker.current;
    if (!walk?.exploring) return;
    if (id === 'release') {
      walk.released = walk.ropeAt();
      if (walk.released) audio.strike(false);
      return;
    }
    if (id === 'up' || id === 'down') return walk.useRope();
    if (id === 'akari' || id === 'ren') {
      if (walk.inLounge) talk(id);
      return;
    }
    if (!quests) return;
    if (id === 'portal' || id === 'return' || id === 'stars') {
      if (!observatoryOpen(journal)) return;
      if (id === 'stars') {
        walk.aurora = !walk.aurora;
        setNotice({ text: walk.aurora ? 'The sky remembers your watch.' : 'The stars grow quiet.' });
      } else {
        walk.crossPortal(id === 'portal');
        setNotice({
          text: id === 'portal' ? 'Moon Observatory · Approach the star wheel' : 'Team Lounge',
        });
      }
      audio.strike(true);
      return;
    }
    if (id === 'iris') return setPanel('iris');
    if (id === 'torch') {
      if (!run.current && activeQuest(journal) === 5) {
        run.current = { left: relayTime, step: 0, trip: walk.trip };
        audio.strike(false);
        setNotice({ text: 'Carry the spark through the gate!' });
      }
      return;
    }
    if (id === 'west' || id === 'east' || id === 'summit') {
      const [next, text] = lightBeacon(journal, id);
      setNotice({ text });
      record(next);
      audio.strike(true);
      return;
    }
    if (id === 'vault') return setPanel('vault');
    if (id === 'bell' && journal.bell) return;
    const [next, text] = discover(journal, id);
    setNotice({ text });
    if (next !== journal) {
      record(next);
      audio.strike(id === 'bell', next.thread < journal.thread);
    }
  }
  const actions = {
    release: 'Release crescent catch',
    up: 'Climb rope',
    down: 'Descend rope',
    akari: 'Talk to Akari',
    ren: 'Talk to Ren',
    portal: 'Enter the moon mirror',
    return: 'Return to the Team Lounge',
    stars: 'Turn the star wheel',
    iris: 'Inspect the five eyes',
    torch: timer ? '' : 'Take an ember',
    west: 'Light the west lantern',
    east: 'Light the east lantern',
    summit: 'Light the summit',
    bell: journal.bell ? '' : 'Jump to ring the bell',
    vault: 'Inspect the lock',
    blade: 'Read inscription',
    sun: 'Read inscription',
  };
  const prompt =
    relic === null
      ? ''
      : typeof relic === 'number'
        ? journal.thread < order.length
          ? 'Press brass disc'
          : ''
        : actions[relic];
  const [full, setFull] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const eventsNav = useRef<HTMLDivElement>(null);
  const place = places[index];
  const eyebrow = domain
    ? 'Domain / ' + domain.code
    : focus === 'fire'
      ? 'Courtyard monument'
      : focus === 'entrance'
        ? 'Club headquarters'
        : focus === 'lounge'
          ? 'Clubhouse / 01F'
          : [CLUB_INFO.institute, 'About the club', 'Our domains', 'Weekly event', 'Club programs'][index];
  const event = index === 3 ? EVENTS['coding-dojo'] : index === 4 ? EVENTS.garuda : undefined;
  const [walking, setWalking] = useState(false);
  const atGate = index === 0 && !walking;
  const [floor, setFloor] = useState(0);
  const inClub = index === clubIndex;
  const placeLabel =
    exploring && terrain
      ? terrain
      : focus === 'fire'
        ? 'Will of Fire'
        : inClub && focus !== 'entrance'
          ? rooms[floor]
          : place.name;
  const info = useCallback(() => {
    if (walker.current?.inObservatory) return setPanel('journal');
    if (walker.current?.inClub()) setPanel('room');
    else walker.current?.toggleInfo();
  }, []);
  const [request, setRequest] = useState<Visit>({ to: index });
  const walker = useRef<Walk | null>(null);
  const notify = useCallback(
    (to: number, free: boolean, level: number, current: ExploreMode, view?: Focus, active = false) => {
      setExploring(active);
      setMode(current);
      setFocus(view);
      setFloor(level);
      setWalking(free);
      setIndex(to);
      if (locationIndex() !== to) history.replaceState(null, '', '#' + places[to].id);
    },
    [],
  );
  const garuda = index === 4;
  const travel = useCallback((to: number) => {
    if (!places[to]) return;
    setEventsOpen(false);
    setEditor(-1);
    setPanel(null);
    if (locationIndex() !== to) history.pushState(null, '', '#' + places[to].id);
    setRequest({ to });
  }, []);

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
      if (e.key === 'Escape') {
        if (!eventsOpen && !touring && !walking) walker.current?.control();
        else if (!eventsOpen && domain) travel(2);
        setEventsOpen(false);
      }
      if (quests && e.code === 'KeyQ') setPanel('journal');
      if (e.code === 'KeyM') setPanel('map');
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
  }, [travel, info, domain, touring, walking, eventsOpen, quests]);

  function startTour() {
    const walk = walker.current;
    if (!walk) return;
    walk.resumeTour();
    if (atGate) walk.advance(1);
  }

  const modes = (
    <div className="mode-switch" role="group" aria-label="Exploration mode">
      <button
        onClick={startTour}
        aria-pressed={atGate ? undefined : touring}
        aria-label="Guided tour"
        title="Scroll between checkpoints"
      >
        <Mouse size={20} />
        <span>
          <strong>
            <span className="mode-prefix">Guided </span>tour
          </strong>
          <small className="desktop-input">Scroll to advance</small>
          <small className="touch-input">Tap the arrows</small>
        </span>
      </button>
      <button
        onClick={() => walker.current?.control()}
        aria-pressed={atGate ? undefined : !touring}
        aria-label="Wander"
        title="Move with WASD or scroll. Drag to look around."
      >
        <Footprints size={20} />
        <span>
          <strong>Wander</strong>
          <small className="desktop-input">WASD or scroll</small>
          <small className="touch-input">Joystick &amp; drag</small>
        </span>
      </button>
    </div>
  );

  return (
    <div
      data-mode={mode}
      className={'app ' + (focus ? 'checkpoint ' + focus : place.id) + (walking ? ' walking' : '')}
    >
      <World
        speaker={panel === 'conversation' ? speaker : null}
        onFrame={missionFrame}
        onTourEnd={() => setPanel('tourEnd')}
        journal={journal}
        onRelic={setRelic}
        interact={interact}
        audio={audio}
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

      <main
        hidden={walking}
        key={focus ?? index}
        aria-label={domain?.name ?? placeLabel}
        aria-live="polite"
      >
        <section className="hero">
          <span className="kicker">{eyebrow}</span>
          {index === 0 && (
            <>
              <h1>
                PW IOI
                <br />
                Tech Club<span>.</span>
              </h1>
              <p>A student-led community of developers, creators, and problem solvers at PW IOI.</p>
              {atGate && modes}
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
          {index === 2 && !focus && (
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
          {domain && (
            <>
              <h1>
                {domain.name}
                <span>.</span>
              </h1>
              <p>{domain.description}</p>
              <ul className="domain-stack" aria-label="Tools and topics">
                {domain.stack.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              <dl className="domain-facts">
                <div>
                  <dt>Club sessions</dt>
                  <dd>{domain.ritual}</dd>
                </div>
                <div>
                  <dt>Member work</dt>
                  <dd>{domain.output}</dd>
                </div>
              </dl>
              <div className="actions">
                <button className="primary" onClick={() => setPanel('register')}>
                  Join the Club <ArrowUpRight size={17} />
                </button>
                <button className="controls" onClick={() => walker.current?.navigate(2, undefined, true)}>
                  All domains <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
          {focus === 'fire' && (
            <>
              <h1>
                Will of
                <br />
                Fire<span>.</span>
              </h1>
              <p>
                The flame stands for the knowledge we pass on, from a first code review to the projects new
                members inherit. Follow the lanterns to meet the team in the clubhouse.
              </p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => setRequest({ to: clubIndex, focus: 'entrance' })}
                >
                  View clubhouse <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}
          {inClub && (
            <>
              <h1>
                {focus === 'lounge' ? rooms[0] : 'Clubhouse'}
                <span>.</span>
              </h1>
              <p>
                {focus === 'lounge'
                  ? 'Meet the teams behind our four domains. Walk up the stairs on the right to see their projects, then cross to the next staircase for Achievements.'
                  : 'Three floors tell the story of the club. Meet the team downstairs, explore live demos in the Project Lab and visit the hall on the top floor.'}
              </p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => (focus === 'lounge' ? walker.current?.control() : travel(clubIndex))}
                >
                  {focus === 'lounge' ? 'Walk around' : 'Enter clubhouse'} <ArrowRight size={18} />
                </button>
                <button className="controls" onClick={() => setPanel('room')}>
                  Room guide <ArrowUpRight size={17} />
                </button>
              </div>
            </>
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
                  ? 'In Wander, approach a computer and press R to sit down. Solve coding challenges, test your code and compete on the leaderboard.'
                  : 'Join a project team at Core Builders or request a guided session with Voyagers. In Wander, approach either desk and press R.'}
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
              {touring && !walking && checkpoint >= 0 ? (
                <>
                  Checkpoint {String(checkpoint + 1).padStart(2, '0')} <em>/ {checkpoints.length}</em>
                </>
              ) : exploring && terrain === 'Moon Observatory' ? (
                'Above the sanctuary'
              ) : inClub ? (
                'Clubhouse  /  0' + (floor + 1) + 'F'
              ) : (
                <>
                  Location 0{index + 1} <em>/ 0{places.length}</em>
                </>
              )}
            </small>
            {placeLabel}
          </span>
        </button>
        {atGate ? (
          <button className="gate-controls" onClick={() => setPanel('controls')}>
            <Gamepad2 size={21} />
            Controls
          </button>
        ) : (
          <div className="tour-controls">
            {touring ? (
              <button
                disabled={!walking && checkpoint <= 0}
                aria-label="Previous checkpoint"
                onClick={() => walker.current?.advance(-1)}
              >
                <ChevronUp size={18} />
              </button>
            ) : (
              <button
                aria-label="Walking controls"
                title="Controls (?)"
                onClick={() => setPanel('controls')}
              >
                <CircleHelp size={19} />
              </button>
            )}
            {modes}
            {touring ? (
              <button
                disabled={walking && checkpoint === checkpoints.length - 1}
                aria-label="Next checkpoint"
                onClick={() => walker.current?.advance(1)}
              >
                <ChevronDown size={18} />
              </button>
            ) : (
              <button aria-label="View location info" title="Location info (F)" onClick={info}>
                <Info size={19} />
              </button>
            )}
          </div>
        )}
        <div className="tools">
          <Sound audio={audio} />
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
      {exploring && editor < 0 && (
        <>
          {quests && (
            <button
              className="journal-toggle"
              onClick={() => setPanel('journal')}
              aria-label="Quest journal"
            >
              <BookOpen size={17} /> Quests{' '}
              <b>
                {completed(journal).filter(Boolean).length}/{completed(journal).length}
              </b>
              <kbd>Q</kbd>
            </button>
          )}
          {quests && timer && <div className="ember-clock">{timer}</div>}
          <button className="jump" aria-label="Jump" onClick={() => walker.current?.jump()}>
            <ChevronsUp size={23} />
            <span>Jump</span>
            <kbd>Space</kbd>
          </button>
          {quests && notice && (
            <div className="find-toast" role="status">
              {notice.text}
            </div>
          )}
          {prompt && relic !== null && (
            <button
              className="inspect relic"
              onClick={() => (relic === 'bell' ? walker.current?.jump() : interact(relic))}
            >
              <kbd>{relic === 'bell' ? 'Space' : 'R'}</kbd> {prompt}
            </button>
          )}
        </>
      )}
      {walking && !prompt && exhibit >= 0 && (
        <button className="inspect garuda-action" onClick={() => inspect(exhibit)}>
          <kbd>R</kbd>
          {exhibits[exhibit].label}
          <ArrowRight size={16} />
        </button>
      )}
      {walking && !prompt && desk >= 0 && (
        <button className="inspect dojo-seat" onClick={() => walker.current?.sit(desk)}>
          <kbd>R</kbd> Sit at computer 0{desk + 1} <ArrowRight size={16} />
        </button>
      )}
      {editor >= 0 && (
        <Suspense fallback={<div className="inspect">Starting editor…</div>}>
          <DojoSession station={editor} leave={stand} />
        </Suspense>
      )}
      {walking && !prompt && project && (
        <button className="inspect" onClick={() => walker.current?.switchDemo()}>
          <kbd>R</kbd>
          {project} <ArrowRight size={16} />
        </button>
      )}
      {walking && !prompt && nearby >= 0 && (
        <button className="inspect" onClick={() => openDomain(nearby)}>
          <kbd>R</kbd> {DOMAINS[nearby].name} <ArrowUpRight size={16} />
        </button>
      )}
      {panel && (
        <Suspense
          fallback={
            <div className="inspect" role="status">
              Opening…
            </div>
          }
        >
          <PanelContent
            key={panel}
            quests={quests}
            startWandering={() => {
              walker.current?.control();
              setPanel(null);
            }}
            speaker={speaker}
            accept={() => {
              if (!walker.current?.inLounge) return;
              const next = acceptWatch(journal, speaker);
              if (next === journal) return;
              record(next);
              setPanel('journal');
            }}
            journal={journal}
            record={record}
            explore={() => {
              setPanel(null);
              walker.current?.control();
            }}
            position={walker.current?.pos}
            unlock={() => {
              if (!ready(journal) || activeQuest(journal) !== 2) return;
              record({ ...journal, open: true });
              audio.strike(true);
            }}
            floor={floor}
            panel={panel}
            setPanel={setPanel}
            travel={travel}
            index={index}
            domain={domain}
            event={event}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
