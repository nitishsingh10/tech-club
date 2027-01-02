import { Voyagers } from './Voyagers';
import { CoreBuilders } from './CoreBuilders';
import { rooms } from '../three/floors';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Diamond, Download, X } from 'lucide-react';
import { CLUB_INFO, DOMAINS, type DomainInfo, type EventInfo } from '../data/clubData';
import { places, type Panel } from '../data/world';

interface Props {
  floor: number;
  panel: NonNullable<Panel>;
  setPanel: (id: Panel) => void;
  travel: (index: number) => void;
  index: number;
  solved: number[];
  solve: () => void;
  domain?: DomainInfo;
  event?: EventInfo;
}

function EventDetails({ event }: { event: EventInfo }) {
  const tracks = event.tracks.map((track) => (
    <div key={track.label}>
      <dt>{track.label}</dt>
      <dd>{track.meta}</dd>
    </div>
  ));
  return (
    <>
      <h2 id="panel-title">{event.name}</h2>
      <p>{event.description}</p>
      <dl>
        <dt>When</dt>
        <dd>{event.schedule}</dd>
        <dt>Where</dt>
        <dd>{event.venue}</dd>
        <dt>Format</dt>
        <dd>{event.format}</dd>
        <dt>Rewards</dt>
        <dd>{event.perks}</dd>
        {tracks}
      </dl>
    </>
  );
}

function Join({ domain, event }: Pick<Props, 'domain' | 'event'>) {
  const endpoint = import.meta.env.VITE_REGISTRATION_URL;
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent' | 'saved' | 'error'>('idle');
  const subject = event?.name ?? 'PW IOI Tech Club';
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = { application: subject, ...Object.fromEntries(new FormData(e.currentTarget)) };
    if (!endpoint) {
      const content = Object.entries(fields)
        .map(([key, value]) => key + ': ' + value)
        .join('\n');
      const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'PW-IOI-application.txt';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('saved');
      return;
    }
    setStatus('busy');
    try {
      const result = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
        signal: AbortSignal.timeout(15000),
      });
      setStatus(result.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  }
  return (
    <>
      <span className="kicker">{event ? 'Event registration' : 'Membership'}</span>
      <h2 id="panel-title">
        {event ? (event.id === 'garuda' ? 'Garuda' : 'Coding Dojo') : 'Join the Club'}
      </h2>
      {status === 'sent' ? (
        <p role="status">Thanks! Your application has been submitted.</p>
      ) : (
        <form onSubmit={submit}>
          <label>
            Full name
            <input required name="name" autoComplete="name" placeholder="Your name" pattern=".*\S.*" />
          </label>
          <label>
            PW IOI email
            <input required name="email" type="email" autoComplete="email" placeholder="name@pwioi.com" />
          </label>
          {event?.id === 'garuda' && (
            <label>
              Squad name
              <input name="squad" required placeholder="Your team name" />
            </label>
          )}
          <label>
            Primary domain
            <select name="domain" defaultValue={domain?.name}>
              {DOMAINS.map((d) => (
                <option key={d.id}>{d.name}</option>
              ))}
            </select>
          </label>
          {!endpoint && (
            <p>
              Online registration isn’t connected. Download your application to share with the club team.
            </p>
          )}
          <button className="primary" disabled={status === 'busy'}>
            {endpoint ? (status === 'busy' ? 'Sending…' : 'Submit Application') : 'Download Application'}
            {endpoint ? <ArrowUpRight size={17} /> : <Download size={17} />}
          </button>
          <div role="status">
            {status === 'saved' && 'Download started. Your details stay on this device.'}
            {status === 'error' && 'Couldn’t confirm submission. Please try again.'}
          </div>
        </form>
      )}
    </>
  );
}

export function PanelContent({
  floor,
  panel,
  setPanel,
  index,
  travel,
  solved,
  solve,
  domain,
  event,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [attempt, setAttempt] = useState(-1);
  const { challenge, name } = places[index];
  const won = solved.includes(index);
  const complete = solved.length === places.length;
  const workshop = panel === 'builders' || panel === 'voyagers';
  const close = () => setPanel(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={workshop ? 'hall-panel ' + panel : undefined}
      aria-labelledby="panel-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="panel">
        <button className="close" onClick={close} aria-label="Close">
          <X size={21} />
        </button>
        {panel === 'builders' && <CoreBuilders hackathon={() => setPanel('detail')} />}
        {panel === 'voyagers' && <Voyagers />}
        {panel === 'join' && <Join />}
        {panel === 'register' && <Join domain={domain} event={event} />}
        {(panel === 'map' || panel === 'menu') && (
          <>
            <span className="kicker">
              {solved.length} of {places.length} seals collected
            </span>
            <h2 id="panel-title">{panel === 'map' ? 'World map' : 'Menu'}</h2>
            <div className="map-list">
              {places.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => travel(i)}
                  aria-current={i === index ? 'location' : undefined}
                >
                  <img src={'/scenes/' + p.id + '.webp'} alt="" />
                  <span>
                    <small>
                      0{i + 1} / {p.section}
                    </small>
                    {p.name}
                  </span>
                  {solved.includes(i) && <Check size={16} aria-label="Seal collected" />}
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
            <button className="text-link" onClick={() => setPanel('controls')}>
              How to explore <ArrowRight size={16} />
            </button>
          </>
        )}
        {panel === 'room' && (
          <>
            <span className="kicker">Clubhouse / 0{floor + 1}F</span>
            <h2 id="panel-title">{rooms[floor]}</h2>
            {floor === 0 && (
              <>
                <p>
                  Meet the four groups behind the club. Take the stairs on the right as you enter to reach
                  the project lab.
                </p>
                {DOMAINS.map((d) => (
                  <p key={d.id}>
                    <strong>{d.name}</strong>
                    <br />
                    {d.ritual}
                  </p>
                ))}
                <button className="primary" onClick={() => setPanel('join')}>
                  Join the team <ArrowUpRight size={18} />
                </button>
              </>
            )}
            {floor === 1 && (
              <>
                <p>
                  Face the central projector and press R or tap the prompt to cycle through three demos.
                  The next staircase starts across the back of the room, opposite the one from the lounge.
                </p>
                <p>
                  <strong>Route planner</strong>
                  <br />
                  Pick a destination on the map. The camera follows a path around obstacles and down the
                  stairs.
                </p>
                <p>
                  <strong>Water surface</strong>
                  <br />
                  Look over the bridge railing. Each leaf landing on the river sends a ring through the
                  reflected lights.
                </p>
                <p>
                  <strong>Garuda orrery</strong>
                  <br />
                  Look for the moving brass orrery between Core Builders and Voyagers in Garuda Hall.
                </p>
                <button className="primary" onClick={() => setPanel('map')}>
                  Open world map <ArrowRight size={18} />
                </button>
              </>
            )}
            {floor === 2 && (
              <>
                <p>
                  The club has won {CLUB_INFO.stats[3].value} hackathons and shipped{' '}
                  {CLUB_INFO.stats[1].value} projects. The trophies celebrate the work of{' '}
                  {CLUB_INFO.stats[2].value} builders across four domains.
                </p>
                {DOMAINS.map((d) => (
                  <p key={d.id}>
                    <strong>{d.name}</strong>
                    <br />
                    {d.output}
                  </p>
                ))}
                <button className="primary" onClick={() => setPanel('quest')}>
                  Clubhouse challenge <Diamond size={18} />
                </button>
              </>
            )}
          </>
        )}
        {panel === 'controls' && (
          <>
            <span className="kicker">Field guide</span>
            <h2 id="panel-title">Controls</h2>
            <p>
              Walk through the gate and over the bridge. Move the mouse to look around, or click and drag. On touchscreens, use the
              thumbstick to move. Select a diamond to collect a seal. Tap a monument or press <kbd>R</kbd>{' '}
              near it to explore its domain. In the dojo, tap a nearby monitor or press <kbd>R</kbd> to
              sit. Use Stand up or <kbd>Esc</kbd> to leave the computer. In Garuda Hall, face a desk and
              press <kbd>R</kbd>. Core Builders is on the left and Voyagers is on the right. Walk onto the
              clubhouse stairs to change floors. Press F inside for the room guide.
            </p>
            <dl className="keys">
              <div>
                <dt>Walk / strafe</dt>
                <dd>
                  <kbd>W</kbd>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd>
                </dd>
              </div>
              <div>
                <dt>Turn</dt>
                <dd>
                  <kbd>←</kbd>
                  <kbd>→</kbd>
                </dd>
              </div>
              <div>
                <dt>Sprint</dt>
                <dd>
                  <kbd>Shift</kbd>
                </dd>
              </div>
              <div>
                <dt>Toggle location info</dt>
                <dd>
                  <kbd>F</kbd>
                </dd>
              </div>
              <div>
                <dt>Play challenge</dt>
                <dd>
                  <kbd>E</kbd>
                </dd>
              </div>
              <div>
                <dt>World map</dt>
                <dd>
                  <kbd>M</kbd>
                </dd>
              </div>
              <div>
                <dt>Controls</dt>
                <dd>
                  <kbd>?</kbd>
                </dd>
              </div>
              <div>
                <dt>Close panel</dt>
                <dd>
                  <kbd>Esc</kbd>
                </dd>
              </div>
            </dl>
            <button className="primary" onClick={() => setPanel('quest')}>
              Try Challenge <Diamond size={16} />
            </button>
          </>
        )}
        {panel === 'quest' && (
          <>
            <span className="kicker">{name}</span>
            <h2 id="panel-title">
              {won ? (complete ? 'All seals collected' : 'Seal collected') : challenge.title}
            </h2>
            <p>{challenge.question}</p>
            {won ? (
              <>
                <p className="success" role="status">
                  {challenge.explanation}
                </p>
                <div className="seals" aria-label={solved.length + ' seals collected'}>
                  {places.map((p, i) => (
                    <Diamond key={p.id} fill={solved.includes(i) ? 'currentColor' : 'none'} />
                  ))}
                </div>
                <button
                  className="primary"
                  onClick={() =>
                    complete ? setPanel('map') : travel(places.findIndex((_, i) => !solved.includes(i)))
                  }
                >
                  {complete ? 'View Map' : 'Next Challenge Location'} <ArrowRight size={17} />
                </button>
              </>
            ) : (
              <>
                <div className="answers">
                  {challenge.choices.map((choice, i) => (
                    <button
                      className="outline"
                      key={choice}
                      aria-pressed={attempt === i}
                      onClick={() => (i === challenge.answer ? solve() : setAttempt(i))}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
                <p role="status">{attempt !== -1 && 'Try again. ' + challenge.hint}</p>
              </>
            )}
          </>
        )}
        {panel === 'detail' && (
          <>
            {domain && (
              <>
                <span className="kicker">Domain {domain.code}</span>
                <h2 id="panel-title">{domain.name}</h2>
                <p>{domain.description}</p>
                <div className="stack">
                  {domain.stack.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <dl>
                  <dt>Club sessions</dt>
                  <dd>{domain.ritual}</dd>
                  <dt>Member work</dt>
                  <dd>{domain.output}</dd>
                </dl>
              </>
            )}
            {event && (
              <>
                <span className="kicker">
                  {event.id === 'garuda' ? 'Annual hackathon' : 'Weekly event'}
                </span>
                <EventDetails event={event} />
              </>
            )}
            <button className="primary" onClick={() => setPanel('register')}>
              {event?.ctaLabel ?? 'Join the Club'} <ArrowUpRight size={17} />
            </button>
            {event?.id === 'garuda' && (
              <button className="text-link" onClick={() => setPanel('builders')}>
                Back to Core Builders <ArrowRight size={16} />
              </button>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
