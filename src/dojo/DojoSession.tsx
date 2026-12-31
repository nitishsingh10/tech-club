import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CodeXml,
  LogOut,
  Play,
  RotateCcw,
  Swords,
  Trophy,
  X,
  RefreshCw,
} from 'lucide-react';
import { Editor } from './Editor';
import { challenges, points, starter, type Score } from './challenges';
import { fetchScores, load, player, postScore, runTests, save, type Mode } from './session';
import type { Evaluation } from './evaluate.mjs';
import './dojo.css';

const draftKey = (name: string, id: string) => 'draft:' + name.toLowerCase() + ':' + id;
const valid = /^[a-zA-Z0-9_-]{2,18}$/;
type Notice = { tone: 'good' | 'bad' | 'info'; text: string };

export default function DojoSession({ station, leave }: { station: number; leave: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(player);
  const [rename, setRename] = useState('');
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      challenges.findIndex((c) => c.id === load('last', '')),
    ),
  );
  const p = challenges[index];
  const [code, setCode] = useState(() => load(draftKey(name, p.id), starter(p)));
  const [version, setVersion] = useState(0);
  const [board, setBoard] = useState<Score[]>([]);
  const [mode, setMode] = useState<Mode>('Connecting');
  const [tab, setTab] = useState<'practice' | 'scores'>('practice');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<Evaluation>();
  const [notice, setNotice] = useState<Notice>();
  const [reset, setReset] = useState(false);
  const active = useRef<AbortController | null>(null);
  const latest = useRef(0);
  const handle = name.toLowerCase();
  const taken = (who: string) =>
    mode === 'Club' &&
    !load('key:' + who.toLowerCase(), '') &&
    board.some((r) => r.name.toLowerCase() === who.toLowerCase());
  const me = taken(handle) ? undefined : board.find((item) => item.name.toLowerCase() === handle);
  const draft = draftKey(name, p.id);
  const ready = mode === 'Local' || mode === 'Club';

  async function refresh() {
    const id = ++latest.current;
    try {
      const data = await fetchScores();
      if (id === latest.current) {
        setMode(data.mode);
        setBoard(data.board);
      }
    } catch {
      if (id === latest.current) setMode('Offline');
    }
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    if (!matchMedia('(pointer:coarse)').matches) el.querySelector<HTMLElement>('.cm-content')?.focus();
    refresh();
    return () => {
      active.current?.abort();
      latest.current++;
      el.close();
    };
  }, []);
  useEffect(() => {
    if (tab === 'scores') {
      refresh();
      const t = setInterval(refresh, 15000);
      return () => clearInterval(t);
    }
  }, [tab]);

  function change(text: string) {
    setCode(text);
    save(draft, text);
    setNotice(undefined);
    setReport(undefined);
    setReset(false);
    if (active.current) {
      active.current.abort();
      active.current = null;
      setBusy(false);
    }
  }
  function select(i: number, who = name) {
    const problem = challenges[i];
    save('last', problem.id);
    setIndex(i);
    setCode(load(draftKey(who, problem.id), starter(problem)));
    setNotice(undefined);
    setReport(undefined);
    setReset(false);
    setVersion((v) => v + 1);
  }
  async function execute(submit: boolean) {
    if (busy || rename || active.current || tab !== 'practice') return;
    if (!code.trim() || code.length > 16000) {
      setNotice({ tone: 'bad', text: 'Enter a solution up to 16,000 characters.' });
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setReport(undefined);
    setReset(false);
    setNotice({ tone: 'info', text: 'Running tests…' });
    try {
      const result = await runTests(p, code, controller.signal);
      if (controller.signal.aborted) return;
      setReport(result);
      if (result.error) throw new Error(result.error);
      const passed = result.rows.filter((r) => r.pass).length;
      if (passed !== p.cases.length)
        throw new Error(passed + ' / ' + p.cases.length + ' passed. Check the results in Test cases.');
      if (!submit) {
        setNotice({ tone: 'good', text: 'All ' + passed + ' tests passed. Submit to record your score.' });
        return;
      }
      setNotice({ tone: 'info', text: 'Judging submission…' });
      const data = await postScore(mode, name, p.id, code, controller.signal);
      if (controller.signal.aborted) return;
      latest.current++;
      setBoard(data.board);
      setNotice({
        tone: 'good',
        text: data.added ? 'Accepted! +' + p.points + ' points.' : 'Accepted. Points already awarded.',
      });
    } catch (error) {
      if (!controller.signal.aborted)
        setNotice({
          tone: 'bad',
          text: error instanceof Error ? error.message : 'Could not run this solution.',
        });
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  const next = challenges.findIndex((c) => !me?.solved.includes(c.id));
  return (
    <dialog
      ref={dialog}
      aria-label="Coding Dojo"
      className="dojo-terminal"
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
    >
      <div className="dt-shell">
        <div className="dt-head">
          <div className="dt-brand">
            <Swords size={25} />
            <div>
              Coding Dojo<small>STATION 0{station + 1}</small>
            </div>
          </div>
          <div className="dt-tabs">
            <button aria-pressed={tab === 'practice'} onClick={() => setTab('practice')}>
              <CodeXml size={17} />
              Practice
            </button>
            <button aria-pressed={tab === 'scores'} onClick={() => setTab('scores')}>
              <Trophy size={16} />
              Leaderboard
            </button>
          </div>
          <button className="dt-leave" onClick={leave} aria-label="Stand up">
            <LogOut size={17} />
            <span>Stand up</span>
            <kbd>Esc</kbd>
          </button>
        </div>
        <div className="dt-player">
          <span className="dt-avatar">{name[0].toUpperCase()}</span>
          {rename ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const who = rename.trim();
                if (valid.test(who) && !taken(who)) {
                  save('handle', who);
                  setName(who);
                  select(index, who);
                  setRename('');
                }
              }}
            >
              <input
                aria-label="Player handle"
                required
                pattern="[A-Za-z0-9_\-]{2,18}"
                maxLength={18}
                title="2–18 letters, numbers, underscores or hyphens"
                autoFocus
                defaultValue={name}
                onChange={(e) => setRename(e.target.value || ' ')}
              />
              <button
                aria-label="Save player"
                disabled={!valid.test(rename.trim()) || taken(rename.trim())}
              >
                <Check size={18} />
              </button>
              <button type="button" aria-label="Cancel" onClick={() => setRename('')}>
                <X size={17} />
              </button>
              {taken(rename.trim()) && (
                <small role="alert" className="bad">
                  Handle taken
                </small>
              )}
            </form>
          ) : (
            <button
              className="dt-handle"
              disabled={busy}
              onClick={() => setRename(name)}
              title="Switch player"
            >
              {name} <ChevronDown size={14} />
            </button>
          )}
          <span className="dt-pts">{me ? points(me) : 0} pts</span>
          <span className="dt-progress">
            {me?.solved.length ?? 0} / {challenges.length} solved
          </span>
          <span className="dt-meter">
            {challenges.map((c) => (
              <i key={c.id} className={me?.solved.includes(c.id) ? 'filled' : ''} />
            ))}
          </span>
        </div>
        {tab === 'scores' ? (
          <section className="dt-leaders">
            <div className="dt-title">
              <h2>Leaderboard</h2>
              <button aria-label="Refresh leaderboard" onClick={refresh}>
                <RefreshCw size={17} />
                Refresh
              </button>
            </div>
            <p>
              {mode === 'Club'
                ? 'Shared on this server'
                : mode === 'Local'
                  ? 'Saved on this browser only'
                  : mode}{' '}
              · Earn points once per challenge. Ties go to more solves, then alphabetical order.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Solved</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {board.map((row, i) => (
                  <tr key={row.name} className={row === me ? 'mine' : ''}>
                    <td>{i + 1}</td>
                    <td>
                      {row.name} {row === me && <small>YOU</small>}
                    </td>
                    <td>
                      {row.solved.length} / {challenges.length}
                    </td>
                    <td>{points(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!board.length && ready && (
              <div className="dt-empty">
                <Trophy size={32} />
                <strong>First place is open</strong>
                <p>Submit a passing solution to claim it.</p>
                <button onClick={() => setTab('practice')}>
                  Choose a challenge <ArrowUpRight size={16} />
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="dt-workspace">
            <section className="dt-problem">
              <div className="dt-select">
                <select
                  aria-label="Challenge"
                  disabled={busy}
                  value={index}
                  onChange={(e) => select(+e.target.value)}
                >
                  {challenges.map((item, i) => (
                    <option key={item.id} value={i}>
                      {me?.solved.includes(item.id) ? '✓ ' : ''}0{i + 1} / {item.title}
                    </option>
                  ))}
                </select>
                <ChevronDown size={17} />
              </div>
              <div className="dt-tags">
                <span>{p.points === 100 ? 'Easy' : p.points === 150 ? 'Medium' : 'Hard'}</span> {p.points}{' '}
                pts {me?.solved.includes(p.id) && <b>✓ Solved</b>}
              </div>
              <p>{p.task}</p>
              <div className="dt-case-title">
                Test cases <span>{p.cases.length}</span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Input</th>
                    <th>Expected</th>
                    <th>Actual</th>
                  </tr>
                </thead>
                <tbody>
                  {p.cases.map(([input, want], i) => {
                    const got = report?.rows[i];
                    return (
                      <tr key={i}>
                        <td>{JSON.stringify(input)}</td>
                        <td>{JSON.stringify(want)}</td>
                        <td className={got ? (got.pass ? 'good' : 'bad') : ''}>
                          {got ? (got.pass ? '✓ ' : '✗ ') + got.output : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
            <section className="dt-ide">
              <div className="dt-file">
                <b>JS</b>solution.js <span>JavaScript</span>
                {reset ? (
                  <>
                    <button
                      onClick={() => {
                        change(starter(p));
                        setVersion((v) => v + 1);
                      }}
                    >
                      Restore starter
                    </button>
                    <button aria-label="Cancel reset" onClick={() => setReset(false)}>
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <button
                    title="Reset code"
                    aria-label="Reset code"
                    disabled={busy}
                    onClick={() => setReset(true)}
                  >
                    <RotateCcw size={15} />
                    Reset
                  </button>
                )}
              </div>
              <Editor key={version} initial={code} onChange={change} run={() => execute(false)} />
              <div className={'dt-status ' + (notice?.tone ?? '')} role="status">
                {notice?.text ?? 'Return your answer from solve(). Ctrl / ⌘ + Enter runs the tests.'}
                {notice?.tone === 'good' && me?.solved.includes(p.id) && next !== -1 && (
                  <button onClick={() => select(next)}>
                    Next challenge <ArrowUpRight size={14} />
                  </button>
                )}
              </div>
              <div className="dt-actions">
                {mode === 'Offline' ? (
                  <button onClick={refresh}>Reconnect</button>
                ) : (
                  <small>
                    {mode === 'Local'
                      ? 'Scores stay on this browser.'
                      : mode === 'Connecting'
                        ? 'Connecting…'
                        : 'Submit sends code for extra tests and lists your handle and score.'}
                  </small>
                )}
                <button disabled={busy || !!rename} onClick={() => execute(false)}>
                  <Play size={15} />
                  Run tests
                </button>
                <button
                  className="dt-submit"
                  disabled={busy || !ready || !!rename}
                  onClick={() => execute(true)}
                >
                  Submit <ArrowUpRight size={17} />
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </dialog>
  );
}
