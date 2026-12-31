import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, ChevronDown, Plus, RefreshCw, Send, Trophy, Users } from 'lucide-react';
import { topics, type Post, removeThread } from '../builders/board';
import './builders.css';

const briefs = [
  {
    title: 'Campus ride sharing',
    question:
      'How will your service match riders going the same way without assigning the last seat twice?',
    plan: 'Divide route matching, booking and the rider interface among teammates. Demo two simultaneous bookings for one seat.',
  },
  {
    title: 'Live contest standings',
    question: 'How will you update a leaderboard during a contest when the same result arrives twice?',
    plan: 'Split scoring, storage and live updates across the team. Replay a submission together and verify the ranking.',
  },
  {
    title: 'Study room reservations',
    question: 'How will you handle cancellations and promote the next student on a waiting list?',
    plan: 'Assign reservations, the queue and notifications to different teammates. Demo the handoff after a cancellation.',
  },
];
const prefix = 'pwioi:garuda:';
function load(key: string) {
  try {
    return localStorage.getItem(prefix + key);
  } catch {
    return null;
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(prefix + key, value);
    return true;
  } catch {
    return false;
  }
}
function token() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');
}
const owner = load('owner') || token();
const owned = new Set<string>();
try {
  const mine = JSON.parse(load('mine') || '[]');
  if (Array.isArray(mine)) for (const id of mine) if (typeof id === 'string') owned.add(id);
} catch {
  /* Corrupt local history should not prevent opening the site. */
}
const api = '/api/garuda';
export function CoreBuilders({ hackathon }: { hackathon: () => void }) {
  const [project, setProject] = useState<number | null>(null);
  const [compose, setCompose] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [mode, setMode] = useState<'Connecting' | 'Shared' | 'Local' | 'Offline'>('Connecting');

  const [name, setName] = useState(load('name') || '');
  const [topic, setTopic] = useState<Post['topic']>(topics[0]);
  const [text, setText] = useState('');
  const [reply, to] = useState<Post>();
  const [busy, setBusy] = useState(false);
  const [error, report] = useState('');
  async function refresh() {
    setBusy(true);
    report('');
    try {
      const res = await fetch(api, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
      if (res.status === 404 || res.headers.get('content-type')?.includes('text/html')) {
        setMode('Local');
        setPosts(JSON.parse(load('local') || '[]'));
      } else {
        if (!res.ok) throw Error();
        setPosts((await res.json()).posts);
        setMode('Shared');
      }
    } catch {
      setMode('Offline');
      report('The board is unavailable. Refresh to reconnect.');
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function write(id?: string) {
    setBusy(true);
    report('');
    const draft = {
      name: name.trim(),
      kind: 'Team' as const,
      topic: reply?.topic || topic,
      text: text.trim(),
      parent: reply?.id || '',
    };
    try {
      let updated: Post[];
      if (mode === 'Local') {
        updated = id ? removeThread(posts, id) : [...posts, { ...draft, id: token() }];
        if (!save('local', JSON.stringify(updated))) throw Error('Browser storage is unavailable.');
      } else {
        const res = await fetch(api, {
          method: id ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, owner, ...draft }),
          signal: AbortSignal.timeout(8000),
        });
        const data = await res.json();
        if (!res.ok) throw Error(data.error);
        updated = data.posts;
      }
      if (id) owned.delete(id);
      else {
        owned.add(updated[updated.length - 1].id);
        save('owner', owner);
        save('name', name);
        setText('');
        setCompose(false);
      }
      save('mine', JSON.stringify([...owned].filter((key) => updated.some((p) => p.id === key))));
      setPosts(updated);
      to(undefined);
    } catch (err) {
      report(err instanceof Error ? err.message : 'Could not update. Refresh the board.');
    } finally {
      setBusy(false);
    }
  }
  const threads = posts.filter((p) => !p.parent && p.kind === 'Team').reverse();
  const ready = !busy && (mode === 'Shared' || mode === 'Local');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (ready && name.trim() && text.trim()) void write();
  }
  function startPost() {
    setCompose(true);
    requestAnimationFrame(() => document.getElementById('message')?.focus());
  }
  function message(p: Post) {
    return (
      <div className="b-message" key={p.id}>
        <strong>{p.name}</strong> {!p.parent && <small>{p.topic}</small>}
        <p>{p.text}</p>
        {!p.parent && (
          <button
            onClick={() => {
              to(p);
              startPost();
            }}
          >
            Reply
          </button>
        )}
        {owned.has(p.id) && (
          <button
            disabled={!ready}
            onClick={() => {
              if (confirm(p.parent ? 'Remove this reply?' : 'Remove this thread and its replies?'))
                void write(p.id);
            }}
          >
            Remove
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="desk-grid">
      <section className="program">
        <span className="kicker">Garuda Hall / 01</span>
        <h2 id="panel-title">Core Builders</h2>
        <p>
          Form a squad, choose a project and split the work. Build one demo together and take it to a
          hackathon or competition.
        </p>
        <h4>System design challenges</h4>
        {briefs.map((brief, i) => (
          <div key={brief.title} className="brief">
            <button aria-expanded={project === i} onClick={() => setProject(project === i ? null : i)}>
              <span>0{i + 1}</span>
              {brief.title}
              <ChevronDown size={16} />
            </button>
            {project === i && (
              <div>
                <p>{brief.question}</p>
                <p>{brief.plan}</p>
                <button
                  onClick={() => {
                    if (!text)
                      setText('Building “' + brief.title + '”. We’re looking for teammates to help with ');
                    to(undefined);
                    startPost();
                  }}
                >
                  Find teammates <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        ))}
        <button className="competition" onClick={hackathon}>
          <Trophy size={17} />
          Garuda Hackathon
          <ArrowRight size={16} />
        </button>
      </section>
      <section className="desk-body">
        <div className="board-heading">
          <h3>Team board</h3>
          <button onClick={refresh} disabled={busy}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
        {compose ? (
          <form onSubmit={submit}>
            {reply && (
              <p className="reply">
                Replying to {reply.name} · {reply.text}
              </p>
            )}
            <div className="desk-pair">
              <label>
                Display name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={30}
                  placeholder="Nickname"
                />
              </label>
              {!reply && (
                <label>
                  Domain
                  <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                    {topics.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <label>
              {reply ? 'Your reply' : 'Team request'}
              <textarea
                id="message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                placeholder={
                  reply
                    ? 'How would you like to contribute?'
                    : 'What are you building and which roles do you need?'
                }
                required
                maxLength={800}
              />
            </label>
            <small>
              {mode === 'Shared'
                ? 'Visible to everyone using this server. Leave out personal details.'
                : mode === 'Local'
                  ? 'Static site. Posts stay in this browser.'
                  : mode}
            </small>
            <div className="board-actions">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  to(undefined);
                  setCompose(false);
                  setText('');
                }}
              >
                Cancel
              </button>
              <button className="desk-action" disabled={!ready || !name.trim() || !text.trim()}>
                {reply ? 'Post reply' : 'Post request'}
                <Send size={15} />
              </button>
            </div>
          </form>
        ) : (
          <button className="desk-action" onClick={startPost}>
            <Plus size={17} />
            Find teammates
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        {!compose && !threads.length && (
          <div className="team-empty">
            <Users size={35} strokeWidth={1.4} />
            <h4>{busy ? 'Loading teams…' : 'No open requests'}</h4>
            <p>
              Post your idea and the roles you need, or choose a system design challenge to get started.
            </p>
          </div>
        )}
        {threads.map((t) => (
          <article key={t.id}>
            {message(t)}
            {posts.filter((p) => p.parent === t.id).map(message)}
          </article>
        ))}
      </section>
    </div>
  );
}
