import { Conversation } from './Conversation';
import { Atlas, Vault, Iris, type AdventureProps } from './Atlas';
import { Voyagers } from './Voyagers';
import { CoreBuilders } from './CoreBuilders';
import { rooms } from '../three/floors';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronRight, Download, X } from 'lucide-react';
import { DOMAINS, type DomainInfo, type EventInfo } from '../data/clubData';
import { places, type Panel } from '../data/world';

interface Props extends AdventureProps {
  floor: number;
  panel: NonNullable<Panel>;
  setPanel: (id: Panel) => void;
  travel: (index: number) => void;
  index: number;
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
  domain,
  event,
  ...adventure
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const atlas = panel === 'map' || panel === 'journal';
  const { quests } = adventure;
  const guide = { ...adventure, panel, setPanel, travel, index };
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
      className={
        panel === 'conversation'
          ? 'conversation'
          : atlas
            ? 'atlas'
            : workshop
              ? 'hall-panel ' + panel
              : undefined
      }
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
        {panel === 'tourEnd' && (
          <>
            <span className="kicker">Team Lounge · Tour complete</span>
            <h2 id="panel-title">Let’s wander.</h2>
            <p>Take your time and explore. The guards in the lounge know a few places the tour misses.</p>
            <button className="primary" onClick={adventure.startWandering}>
              Wander this world <ArrowRight size={18} />
            </button>
            <button className="text-link" onClick={close}>
              Stay on the tour
            </button>
          </>
        )}
        {panel === 'conversation' && <Conversation {...adventure} close={close} />}
        {quests && panel === 'iris' && <Iris {...guide} />}
        {panel === 'builders' && <CoreBuilders hackathon={() => setPanel('detail')} />}
        {panel === 'voyagers' && <Voyagers />}
        {panel === 'join' && <Join />}
        {panel === 'register' && <Join domain={domain} event={event} />}
        {atlas && <Atlas {...guide} />}
        {quests && panel === 'vault' && <Vault {...guide} />}
        {panel === 'menu' && (
          <>
            <span className="kicker">Sanctuary guide </span>
            <h2 id="panel-title">Menu</h2>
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
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
            {quests && (
              <button className="text-link" onClick={() => setPanel('journal')}>
                Quest journal <ArrowRight size={16} />
              </button>
            )}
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
            {floor === 2 && <p>A lot to be achieved</p>}
          </>
        )}
        {panel === 'controls' && (
          <>
            <span className="kicker">Field guide</span>
            <h2 id="panel-title">Controls</h2>
            <p>
              <strong>Guided tour</strong> takes you between checkpoints. Scroll down to go forward or up
              to go back. You can also tap the arrows.
            </p>
            <p>
              <strong>Wander</strong> lets you move with WASD or the thumbstick. Drag to look around.
              Scroll down to walk ahead and up to back up. Switch modes at the bottom of the screen.
            </p>
            <p>
              Press Space or tap Jump to land on rocks. Use R to interact with nearby objects.
              {quests
                ? ' The two guards in the Team Lounge can give you hints. Q opens your journal and rewards.'
                : ' Press R beside a guard in the Team Lounge to talk.'}
            </p>
            <p>
              Tap a monument or press <kbd>R</kbd> near it to explore its domain. In the dojo, tap a nearby
              monitor or press <kbd>R</kbd> to sit. Use Stand up or <kbd>Esc</kbd> to leave the computer.
              In Garuda Hall, face a desk and press <kbd>R</kbd>. Core Builders is on the left and Voyagers
              is on the right. Walk onto the clubhouse stairs to change floors. Press F inside for the room
              guide.
            </p>
            <dl className="keys">
              <div>
                <dt>Tour · Previous / next</dt>
                <dd>
                  <kbd>PgUp</kbd>
                  <kbd>PgDn</kbd>
                </dd>
              </div>
              <div>
                <dt>Wander · Move</dt>
                <dd>
                  <kbd>W</kbd>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd>
                </dd>
              </div>
              <div>
                <dt>Jump</dt>
                <dd>
                  <kbd>Space</kbd>
                </dd>
              </div>
              {quests && (
                <div>
                  <dt>Quest journal</dt>
                  <dd>
                    <kbd>Q</kbd>
                  </dd>
                </div>
              )}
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
          </>
        )}
        {panel === 'detail' && (
          <>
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
