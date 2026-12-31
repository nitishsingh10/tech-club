import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Braces,
  BrainCircuit,
  Check,
  ChevronRight,
  CodeXml,
  GitBranch,
  Send,
  Compass,
} from 'lucide-react';
import { DOMAINS, type DomainId } from '../data/clubData';
import { formats } from '../builders/board';

const sessions = {
  'web-dev': { icon: CodeXml, example: 'Build a sign-up form and connect it to an API.' },
  cp: { icon: Braces, example: 'Spot when a graph problem calls for breadth-first search.' },
  aiml: { icon: BrainCircuit, example: 'Train a text classifier and understand its mistakes.' },
  'open-source': { icon: GitBranch, example: 'Find a first issue and open a pull request.' },
};
export function Voyagers() {
  const [domain, choose] = useState<DomainId>(DOMAINS[0].id);
  const [status, setStatus] = useState<'ready' | 'pending' | 'sent' | 'download'>('ready');
  const [error, report] = useState('');
  const busy = status === 'pending';
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const request = { ...data, domain };
    setStatus('pending');
    report('');
    try {
      const response = await fetch('/api/voyagers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(10000),
      });
      if (
        response.status === 404 ||
        response.status === 405 ||
        response.headers.get('content-type')?.includes('text/html')
      ) {
        const text = Object.entries(request)
          .map(([key, value]) => key + ' – ' + value)
          .join('\n');
        const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'voyagers-request.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus('download');
        return;
      }
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error(result.error || 'Please try again.');
      setStatus('sent');
    } catch (err) {
      setStatus('ready');
      report(
        err instanceof Error && err.name === 'Error'
          ? err.message
          : 'Could not confirm submission. Please check your connection and try again.',
      );
    }
  }
  const selected = DOMAINS.find((d) => d.id === domain)!;
  return (
    <div className="desk-grid">
      <section className="program">
        <span className="kicker">Garuda Hall / 02</span>
        <h2 id="panel-title">Voyagers</h2>
        <p>
          Choose a domain and tell us what you want to learn. Watch a live walkthrough, ask a mentor for
          guidance or practice with peers.
        </p>
        <div className="domain-options" role="group" aria-label="Choose a domain">
          {DOMAINS.map((d) => {
            const Icon = sessions[d.id].icon;
            return (
              <button
                type="button"
                key={d.id}
                aria-pressed={domain === d.id}
                disabled={status !== 'ready'}
                onClick={() => choose(d.id)}
              >
                <Icon size={18} />
                {d.name}
                <ChevronRight size={15} />
              </button>
            );
          })}
        </div>
      </section>
      <section className="desk-body">
        {status === 'sent' || status === 'download' ? (
          <div className="receipt" role="status">
            {status === 'sent' ? <Check size={38} /> : <Compass size={38} />}
            <h3>{status === 'sent' ? 'Request received' : 'Request downloaded'}</h3>
            <p>
              {status === 'sent'
                ? 'Your ' +
                  selected.name +
                  ' request has been saved for the Voyagers team. The team arranges session dates separately.'
                : 'This static site cannot send requests. Share the downloaded file with the Voyagers team.'}
            </p>
            <button className="desk-action" onClick={() => setStatus('ready')}>
              Request another topic <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <h3>Request a session</h3>
            <form onSubmit={submit} aria-busy={busy}>
              <label>
                What would you like to learn?
                <textarea
                  disabled={busy}
                  name="topic"
                  rows={4}
                  placeholder={'For example, ' + sessions[domain].example}
                  required
                  maxLength={600}
                  onChange={(e) =>
                    e.target.setCustomValidity(
                      e.target.value.trim() ? '' : 'Describe a topic you want to learn.',
                    )
                  }
                />
              </label>
              <label>
                Preferred format
                <select disabled={busy} name="format" defaultValue={formats[0]}>
                  {formats.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <div className="desk-pair">
                <label>
                  Your name
                  <input
                    disabled={busy}
                    name="name"
                    required
                    autoComplete="name"
                    maxLength={80}
                    pattern=".*\S.*"
                    placeholder="Full name"
                  />
                </label>
                <label>
                  Email
                  <input
                    disabled={busy}
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                </label>
              </div>
              <small>Your request goes to the Voyagers team and stays off the public team board.</small>
              {error && <p role="alert">{error}</p>}
              <button className="desk-action" disabled={busy}>
                {busy ? 'Sending…' : 'Send request'}
                <Send size={16} />
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
