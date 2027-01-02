import { guides, gifts, patrons, type Guide } from '../data/guides';
import { useState } from 'react';
import {
  ArrowRight,
  Mountain,
  Eye,
  Timer,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Sparkles,
  KeyRound,
  Waypoints,
} from 'lucide-react';
import {
  combination,
  activeQuest,
  nextLead,
  observatoryOpen,
  equipped,
  turnEye,
  allEyes,
  fresh,
  completed,
  marks,
  order,
  ready,
  riddles,
  symbols,
  type Journal,
} from '../data/mysteries';
import { places, type Panel } from '../data/world';
import { beds, clubZ, fireZ, hallX, hallZ } from '../three/layout';
import { monuments } from '../three/monuments';

export interface AdventureProps {
  quests: boolean;
  speaker: Guide;
  startWandering: () => void;
  accept: () => void;
  journal: Journal;
  record: (j: Journal) => void;
  explore: () => void;
  position?: { x: number; y: number };
  unlock: () => void;
}
interface AtlasProps extends AdventureProps {
  panel: Panel;
  setPanel: (id: Panel) => void;
  travel: (i: number) => void;
  index: number;
}

// Compress the wooded edge of the chart while keeping the sanctuary at its original scale.
const mx = (x: number) => (x < -24.8 ? 51.2 + (x + 24.8) * 1.4 : 200 + x * 6);
const my = (z: number) => 403 + z * 5;
const pins = [
  [0, 0],
  [0, -10],
  [0, -29],
  [-hallX, hallZ],
  [hallX, hallZ],
  [0, clubZ],
];

function Chart({ position, travel, index }: AtlasProps) {
  return (
    <div className="chart">
      <svg viewBox="0 0 400 520" aria-hidden="true">
        <defs>
          <pattern id="map-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0 H0 V24" fill="none" stroke="#bad3ba" opacity=".09" />
          </pattern>
          <g id="pagoda" fill="#34281e" stroke="#d9af70" strokeWidth="1.4" strokeLinejoin="round">
            <path d="M-24 10V-11H24V10Z M-31 -7 Q-17 -7 0 -24 Q17 -7 31 -7 Q0 -1 -31 -7Z M0 -24v-6" />
            <path d="M-16 10V-4M16 10V-4M-6 10V-3H6V10M-29 10H29M-32 14H32" fill="none" />
          </g>
          <path id="pine" d="M0 -12 L-5 -4H-2L-8 4H-4L-10 11H10L4 4H8L2 -4H5Z" />
        </defs>
        <rect width="400" height="520" fill="url(#map-grid)" />
        <g stroke="#87a18b" fill="none" opacity=".19">
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i}>
              <path
                transform={'translate(' + -i * 8 + ' ' + -i * 3 + ')'}
                d="M-4 273 Q79 209 44 157 T95 89 T169 -6"
              />
              <path
                transform={'translate(' + i * 7 + ' ' + -i * 3 + ')'}
                d="M402 247 Q321 227 347 152 T301 99 T225 -5"
              />
              <path
                transform={'translate(0 ' + i * 6 + ')'}
                d="M-8 379 Q75 449 109 423 T164 551 M411 392 Q320 467 289 436 T229 540"
              />
            </g>
          ))}
        </g>
        <g fill="#28443e" stroke="#647864" strokeWidth=".6">
          {[
            [15, 221],
            [39, 236],
            [24, 251],
            [10, 269],
            [40, 276],
            [21, 289],
            [49, 307],
            [11, 314],
          ].map(([x, y]) => (
            <use key={y} href="#pine" x={x} y={y} />
          ))}
          {beds.map(([x, z], i) =>
            [-1, 1].map((k) => (
              <g key={k * i + k} transform={'translate(' + mx(x * k) + ' ' + my(z) + ')'}>
                <use href="#pine" transform="translate(-8 3) scale(.66)" />
                <use href="#pine" />
                <use href="#pine" transform="translate(8 6) scale(.52)" />
              </g>
            )),
          )}
        </g>
        <path
          d="M0 332Q72 311 138 323T274 320Q335 308 400 317V369Q332 351 269 372T129 378T0 388Z"
          fill="#193e49"
          stroke="#44818a"
        />
        <g stroke="#7daeb1" fill="none" opacity=".46">
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              transform={'translate(0 ' + i * 8 + ')'}
              d="M0 343Q70 320 130 332T262 330T401 323"
            />
          ))}
        </g>
        <g stroke="#b4945e" fill="none" strokeWidth="5" opacity=".72">
          <path d="M200 74V484 M92 173V213Q92 249 128 249H272Q308 249 308 213V173 M156 299H244" />
          <circle cx="200" cy={my(fireZ)} r="23" fill="#152224" />
        </g>
        <g stroke="#c6a371" fill="#493624">
          <rect x="185" y="323" width="30" height="60" />
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} d={'M185 ' + (328 + i * 5) + 'h30'} />
          ))}
          {monuments.map(({ x, z, color }) => (
            <rect
              key={color}
              x={mx(x) - 6}
              y={my(z) - 6}
              width="12"
              height="12"
              fill={'#' + color.toString(16)}
              fillOpacity=".7"
            />
          ))}
        </g>
        <g transform={'translate(200 ' + my(fireZ) + ')'} fill="#fa8654">
          <path d="M-4 11Q-14 4 -6 -5Q-6 3 -3 1 Q2 -4 -2 -14Q17 4 5 11Q7 4 1 0Q2 4 -4 11" />
        </g>
        <use href="#pagoda" transform="translate(200 70) scale(1.42)" />
        <use href="#pagoda" x="92" y="173" />
        <use href="#pagoda" x="308" y="173" />
        <path
          d="M180 417L182 395 M218 395L220 417M170 391Q200 397 230 391M175 400H225"
          fill="none"
          stroke="#ed7156"
          strokeWidth="4"
        />
        <g textAnchor="middle" fill="#d6bc86" fontSize="11" fontFamily="serif">
          <text x="355" y="34">
            N
          </text>
          <path d="M355 40l-6 23 6-4 6 4Z" />
          <text x="302" y="349" fontStyle="italic" fill="#afe4ec">
            Falls
          </text>
        </g>
      </svg>
      {pins.map(([x, z], i) => (
        <button
          key={i}
          className={'map-pin pin-' + i}
          aria-current={i === index ? 'location' : undefined}
          onClick={() => travel(i)}
          style={{ left: mx(x) / 4 + '%', top: my(z) / 5.2 + '%' }}
        >
          {places[i].name}
        </button>
      ))}
      {position && (
        <span
          className="player-dot"
          role="img"
          aria-label="You are here"
          style={{ left: mx(position.x) / 4 + '%', top: my(position.y) / 5.2 + '%' }}
        />
      )}
      <small className="map-legend">You are here</small>
    </div>
  );
}

function Inscriptions({ journal: j }: { journal: Journal }) {
  return (
    <div className="rubbings">
      <span>
        Steel <b>{j.blade ? marks.blade : '··'}</b>
      </span>
      <span>
        Sun <b>{j.sun ? marks.sun : '··'}</b>
      </span>
    </div>
  );
}

export function Atlas(props: AtlasProps) {
  const { panel, setPanel, journal: j, index, travel, explore, record } = props;
  const quests = props.quests && panel === 'journal';
  const done = completed(j);
  const first = activeQuest(j);
  const entries = done.flatMap((earned, i) => (earned ? [i] : [])).reverse();
  if (first !== -1) entries.unshift(first);
  const icons = [Bell, Waypoints, KeyRound, Eye, Mountain, Timer];
  return (
    <div className="atlas-body">
      <Chart {...props} />
      <section className="atlas-notes">
        <span className="kicker">Sanctuary guide</span>
        <h2 id="panel-title">{quests ? 'Quest journal' : 'World map'}</h2>
        {props.quests && (
          <div className="atlas-tabs">
            <button aria-pressed={!quests} onClick={() => setPanel('map')}>
              Places
            </button>
            <button aria-pressed={quests} onClick={() => setPanel('journal')}>
              Quests{' '}
              <span>
                {done.filter(Boolean).length}/{done.length}
              </span>
            </button>
          </div>
        )}
        {quests ? (
          <div className="journal">
            {!observatoryOpen(j) && (
              <div className="chapter">
                <b>{first < 0 ? 'NEXT GUARD' : 'CHAPTER 0' + (first + 1)}</b>
                {nextLead(j)}
              </div>
            )}
            {observatoryOpen(j) && (
              <p className="lead">
                <b>Moon Observatory unlocked.</b> Walk through the moon mirror behind the Team Lounge table
                and turn the star wheel.
              </p>
            )}
            {entries.map((i) => {
              const { verse, hint, name } = riddles[i];
              const Icon = icons[i];
              return (
                <details key={name} open={i === first} className={done[i] ? 'bound' : ''}>
                  <summary>
                    <Icon size={18} />
                    {name}
                    {done[i] ? <Check size={17} /> : <ChevronDown size={16} />}
                  </summary>
                  <p>{verse}</p>
                  <div className="gift">
                    <strong>
                      {guides[patrons[i]].name} · {done[i] ? 'Earned' : 'Reward'} · {gifts[i][0]}
                    </strong>
                    {done[i] && (
                      <>
                        {gifts[i][1]}
                        <button
                          aria-pressed={equipped(j, i)}
                          onClick={() => record({ ...j, disabled: j.disabled ^ (1 << i) })}
                        >
                          <Sparkles size={15} />
                          {equipped(j, i) ? 'Equipped · Turn off' : 'Equip reward'}
                        </button>
                      </>
                    )}
                  </div>
                  {i === 1 && (
                    <div className="thread">
                      {order.map((id, k) => (
                        <span key={k}>{k < j.thread ? symbols[id] : '?'}</span>
                      ))}
                    </div>
                  )}
                  {i === 2 && <Inscriptions journal={j} />}
                  {i === 3 && j.eyes === allEyes && <p>All five eyes are awake.</p>}
                  {i === 4 && (
                    <div className="thread">
                      {['West', 'East', 'Summit'].map((name, k) => (
                        <span key={name}>
                          {j.fires & (1 << k) ? '✓ ' : ''}
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                  {!done[i] && (
                    <details className="hint">
                      <summary>Reveal hint</summary>
                      <p>{hint}</p>
                    </details>
                  )}
                </details>
              );
            })}
            <button className="primary" onClick={explore}>
              Continue wandering <ArrowRight size={17} />
            </button>
            <p className="quest-note">
              Each chapter unlocks the next. Open a finished chapter to manage its reward. Progress saves
              on this device.
            </p>
          </div>
        ) : (
          <>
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
                  <ArrowRight size={15} />
                </button>
              ))}
            </div>
            <button className="text-link" onClick={() => setPanel('controls')}>
              <Compass size={17} /> How to explore
            </button>
          </>
        )}
      </section>
    </div>
  );
}

export function Vault({ journal: j, unlock, setPanel, travel }: AtlasProps) {
  const [digits, setDigits] = useState([0, 0, 0, 0]);
  const [miss, setMiss] = useState(false);
  function turn(i: number, dir: number) {
    setMiss(false);
    setDigits((old) => old.map((n, k) => (i === k ? (n + dir + 10) % 10 : n)));
  }
  return (
    <>
      <span className="kicker">The lantern lock</span>
      <h2 id="panel-title">{j.open ? 'Night of lanterns' : 'The hidden lock'}</h2>
      {j.open ? (
        <>
          <p>
            You earned Sky lanterns. Look up from the gate to see them above the trees. Manage this reward
            in your journal. Ren awaits in the Team Lounge.
          </p>
          <button className="primary" onClick={() => travel(5)}>
            Go to the clubhouse <ArrowRight size={17} />
          </button>
        </>
      ) : !ready(j) ? (
        <>
          <p>
            The lock needs{' '}
            {[
              !j.bell && 'the bell’s voice',
              j.thread < 4 && 'the golden thread',
              !j.blade && 'the steel inscription',
              !j.sun && 'the sun inscription',
            ]
              .filter(Boolean)
              .join(' · ')}
            .
          </p>
          <button className="primary" onClick={() => setPanel('journal')}>
            Read the journal <ArrowRight size={17} />
          </button>
        </>
      ) : (
        <>
          <p>Sun speaks first. Steel answers. Each gives one digit, then they trade places again.</p>
          <Inscriptions journal={j} />
          <div className="tumblers">
            {digits.map((d, i) => (
              <div key={i}>
                <button aria-label={'Raise digit ' + (i + 1)} onClick={() => turn(i, 1)}>
                  <ChevronUp />
                </button>
                <b>{d}</b>
                <button aria-label={'Lower digit ' + (i + 1)} onClick={() => turn(i, -1)}>
                  <ChevronDown />
                </button>
              </div>
            ))}
          </div>
          {miss && <p role="status">The pins slip. Try alternating the two inscriptions.</p>}
          <button
            className="primary"
            onClick={() => (digits.join('') === combination ? unlock() : setMiss(true))}
          >
            Turn the key <KeyRound size={18} />
          </button>
        </>
      )}
    </>
  );
}

export function Iris({ journal: j, record, setPanel }: AtlasProps) {
  const awake = j.eyes === allEyes;
  return (
    <>
      <span className="kicker">Behind the roar</span>
      <h2 id="panel-title">{awake ? 'The eyes awaken' : 'The hollow heart'}</h2>
      {awake ? (
        <p>You earned River stars. Blue fireflies now gather over the river and inside the grotto.</p>
      ) : (
        <p>“Touch one eye and its two neighbours blink with it. Wake all five.”</p>
      )}
      <div className={'iris ' + (awake ? 'awake' : '')}>
        {[0, 1, 2, 3, 4].map((i) => (
          <button
            key={i}
            aria-label={'Eye ' + (i + 1)}
            aria-pressed={!!(j.eyes & (1 << i))}
            disabled={awake}
            style={{
              left: 50 + 36 * Math.sin((i * Math.PI * 2) / 5) + '%',
              top: 50 - 36 * Math.cos((i * Math.PI * 2) / 5) + '%',
            }}
            onClick={() => record({ ...j, eyes: turnEye(j.eyes, i) })}
          >
            <Eye size={25} />
          </button>
        ))}
        <b>{[...j.eyes.toString(2)].filter((c) => c === '1').length}/5</b>
      </div>
      {awake ? (
        <button className="primary" onClick={() => setPanel('journal')}>
          Open journal <ArrowRight size={17} />
        </button>
      ) : (
        <button className="text-link" onClick={() => record({ ...j, eyes: fresh.eyes })}>
          Reset the eyes
        </button>
      )}
    </>
  );
}
