import { useState } from 'react';
import { ArrowRight, MessageCircle, CornerDownLeft } from 'lucide-react';
import { guides, lines } from '../data/guides';
import { activeQuest, canAccept, completed, hintKey, observatoryOpen, riddles } from '../data/mysteries';
import type { AdventureProps } from './Atlas';

export function Conversation({ speaker, journal, accept, close }: AdventureProps & { close: () => void }) {
  const guide = guides[speaker];
  const joined = !!(journal.contracts & guide.bit);
  const done = completed(journal);
  const current = activeQuest(journal);
  const todo = guide.tasks.filter((i) => i === current);
  const waiting = speaker === 'ren' && (!journal.open || !(journal.contracts & 1));
  const [page, setPage] = useState<'hello' | 'offer' | number>('hello');
  const hint = typeof page === 'number';
  const finished = guide.tasks.find((i) => done[i]);
  const key = hint
    ? hintKey(journal, page)
    : page === 'offer'
      ? 'offer'
      : !joined
        ? 'hello'
        : observatoryOpen(journal)
          ? 'finish'
          : !todo.length
            ? 'thanks'
            : finished !== undefined
              ? 'one'
              : 'back';
  const line = waiting
    ? 'Seek Akari in the ivory mask. Once you open the lantern lock, bring its light back to me.'
    : lines[speaker][key];
  return (
    <div className="speaker" style={{ '--ink': guide.color } as React.CSSProperties}>
      <span className="kicker">Team Lounge · {guide.title}</span>
      <h2 id="panel-title">{guide.name}</h2>
      <p aria-live="polite" key={String(page)}>
        {line}
      </p>
      <div className="replies">
        {hint ? (
          <button onClick={() => setPage('hello')}>
            <CornerDownLeft size={16} />
            Ask something else
          </button>
        ) : canAccept(journal, speaker) ? (
          page === 'hello' ? (
            <button onClick={() => setPage('offer')}>
              <MessageCircle size={16} />
              How can I help?
            </button>
          ) : (
            <button onClick={accept}>
              <ArrowRight size={16} />
              Accept missions
            </button>
          )
        ) : (
          todo.map((i) => (
            <button key={i} onClick={() => setPage(i)}>
              <MessageCircle size={16} />
              {riddles[i].name} · Ask for a hint
            </button>
          ))
        )}
        <button onClick={close}>{joined ? 'See you later' : 'Maybe later'}</button>
      </div>
    </div>
  );
}
